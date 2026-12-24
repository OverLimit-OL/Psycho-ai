"""Account integration against a disposable database and simulated providers."""
import importlib.util
import json
import os
from pathlib import Path
import re
import tempfile
import unittest
from unittest.mock import patch

from cryptography.fernet import Fernet


def view(response):
    return json.loads(re.search(rb'id="view-data"[^>]*>(.*?)</script>', response.data, re.S)[1])


class AccountTests(unittest.TestCase):
    def setUp(self):
        root = Path.cwd()
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.addCleanup(os.chdir, root)
        os.chdir(tmp)
        self.enterContext(patch.dict(os.environ, {
            "PYTHON_DOTENV_DISABLED": "1", "FERNET_KEY": Fernet.generate_key().decode(),
            "GOOGLE_CLIENT_ID": "mock.invalid", "PUBLIC_URL": "https://example.org",
            "SMTP_HOST": "mail.invalid", "SMTP_FROM": "noreply@example.org",
        }))
        spec = importlib.util.spec_from_file_location("main", root / "main.py")
        self.main = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.main)
        self.addCleanup(self.main.conn.close)
        self.app = self.main.app
        self.app.testing = True
        self.client = self.app.test_client()
        self.login = dict(email="example@example.org", password="Example!123")
        self.post(self.client, "/register", dict(self.login, name="نور أحمد", terms="on"))

    def post(self, client, path, data):
        csrf = view(client.get("/dashboard" if client.get("/account/session").json["workspace"] else "/login"))["csrf"]
        return client.post(path, data=data, headers={"X-CSRFToken": csrf})

    def test_sessions(self):
        c = self.client
        c.set_cookie("user_id","1")
        self.assertEqual(view(c.get("/login"))["view"], "login")
        self.assertEqual(c.post("/login", data=self.login).status_code, 400)
        self.assertEqual(self.post(c, "/login", self.login).location, "/dashboard")
        other = self.app.test_client()
        self.post(other, "/login", self.login)
        scope = c.get("/account/session").json["workspace"]
        for path in ("/settings","/dashboard","/history","/new-entry","/write","/reports","/calendar","/templates","/memories","/insights"):
            data = view(c.get(path))
            self.assertEqual(data["name"],"نور أحمد")
            self.assertTrue(data["props"]["account"] and data["csrf"])
        self.assertEqual(c.post("/delete-ac").status_code, 400)
        self.post(c, "/delete-ac", {"current_password":"incorrect", "confirm":"DELETE"})
        self.assertTrue(c.get("/account/session").json["workspace"])
        self.post(c, "/change-password", dict(current_password=self.login["password"],new_password="Updated!123",confirmation="Updated!123"))
        self.assertIsNone(other.get("/account/session").json["workspace"])
        self.assertEqual(c.get("/account/session").json["workspace"],scope)
        self.post(c, "/logout", {})
        self.assertIsNone(c.get("/account/session").json["workspace"])
        self.assertEqual(self.post(c, "/login", self.login).location, "/login")

    def test_history_isolation_and_email_reuse(self):
        c = self.client
        self.post(c, "/login", self.login)
        old = c.get("/account/session").json["workspace"]
        db = self.main.conn
        uid = db.execute("SELECT id FROM users WHERE email=?", (self.login["email"],)).fetchone()[0]
        with db:
            db.execute(
                "INSERT INTO history (user_id, date, usr_req, cht_rr_tk) VALUES (?,?,?,?)",
                (uid, "2026-01-01", "Private fictional note", "earlier-record"),
            )
        self.assertEqual(len(view(c.get("/account/history"))["props"]["entries"]), 1)
        self.assertIn(b"Private fictional note", c.get("/download_history").data)
        self.assertEqual(view(c.get("/p/chat?chpaV1=earlier-record"))["props"]["saved"]["text"],
                         "Private fictional note")
        other = self.app.test_client()
        second = dict(self.login, email="other@example.org")
        self.post(other, "/register", dict(second, name="Another Example", terms="on"))
        self.post(other, "/login", second)
        self.assertNotIn(b"Private fictional note", other.get("/download_history").data)
        self.assertNotIn(b"Private fictional note", other.get("/p/chat?chpaV1=earlier-record").data)
        self.post(other, "/edit", dict(name="Other Name", email=self.login["email"],
                                      current_password=second["password"]))
        self.assertEqual(view(other.get("/settings"))["email"], second["email"])
        result = self.post(c, "/delete-ac", dict(confirm="حذف", current_password=self.login["password"]))
        self.assertTrue(result.json["success"])
        self.assertEqual(db.execute("SELECT count(*) FROM history").fetchone()[0], 0)
        self.assertEqual(db.execute("SELECT count(*) FROM account_sessions WHERE workspace=?", (old,)).fetchone()[0], 0)
        self.post(c, "/register", dict(self.login, name="New Profile", terms="on"))
        self.post(c, "/login", self.login)
        self.assertNotEqual(c.get("/account/session").json["workspace"], old)
        self.assertNotIn(b"data-legacy-owner", c.get("/dashboard").data)
        self.assertEqual(view(other.get("/settings"))["email"], second["email"])

    def test_recovery(self):
        c = self.client
        with patch.object(self.main, "send_reset") as send:
            for _ in range(2):
                self.post(c, "/forgot-password", {"email":self.login["email"]})
            send.assert_called_once()
            token = send.call_args.args[1]
        data = dict(token=token, new_password="Changed!456", confirmation="Changed!456")
        self.post(c, "/reset-password", data)
        data.update(new_password="Again!432", confirmation="Again!432")
        self.post(c, "/reset-password", data)
        self.assertEqual(self.post(c,"/login",dict(self.login,password="Changed!456")).location,"/dashboard")

    def test_google(self):
        c = self.client
        def google():
            csrf = view(c.get("/login"))["csrf"]
            return c.post("/google-login",json={"credential":"fixture"},headers={"X-CSRFToken":csrf})
        claims = dict(email=self.login["email"],name="Example Google",email_verified=False,sub="fake")
        with patch.object(self.main.id_token, "verify_oauth2_token",return_value=claims):
            self.assertEqual(google().status_code,400)
            claims.update(email_verified=True)
            self.assertEqual(google().status_code,409)
            claims.update(email="another@example.org")
            self.assertTrue(google().json["success"])
            self.assertFalse(view(c.get("/settings"))["props"]["passwordLogin"])
            scope = c.get("/account/session").json["workspace"]
            self.post(c,"/logout",{})
            self.assertTrue(google().json["success"])
            self.assertEqual(c.get("/account/session").json["workspace"],scope)
