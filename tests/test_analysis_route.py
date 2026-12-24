"""No live services, application database or real credentials."""

from concurrent.futures import ThreadPoolExecutor
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from base_ai import service, shared
from base_ai.psycho import PsychoAnalyzer
from guest_collector import DailyAllowance


class TestGuestAccess(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from cryptography.fernet import Fernet

        cls.folder = tempfile.TemporaryDirectory()
        cls.root = Path.cwd()
        os.chdir(cls.folder.name)
        cls.environment = patch.dict(
            os.environ,
            FERNET_KEY=Fernet.generate_key().decode(),
            PYTHON_DOTENV_DISABLED="1",
            GEMINI_API_KEY="shared-primary",
            GROQ_API_KEY="shared-backup",
            CEREBRAS_API_KEY="shared-third",
        )
        cls.environment.start()
        import main

        cls.main = main

    @classmethod
    def tearDownClass(cls):
        cls.main.conn.close()
        cls.environment.stop()
        os.chdir(cls.root)
        cls.folder.cleanup()

    def setUp(self):
        self.client = self.main.app.test_client()
        self.requests = []
        self.fail = False

        def handle(req):
            self.requests.append(req)
            if self.fail:
                return httpx.Response(503, text="private upstream details")
            result = dict(
                anxiety=0,
                stress=1,
                depression=0,
                trigger_words=["walk", "invented"],
                risk_level="Low",
                advice="You took a walk and gave yourself some time to reflect.",
                need_doctor=False,
                doctor_recommendation="Rest.",
                actionable_tasks=["Take a moment", "Write a line"],
            )
            return httpx.Response(
                200,
                text="data: "
                + json.dumps(
                    {
                        "choices": [
                            {
                                "delta": {"content": json.dumps(result)},
                                "finish_reason": "stop",
                            }
                        ]
                    }
                )
                + "\n\n",
            )

        def analyzer(key, **options):
            return PsychoAnalyzer(key, transport=httpx.MockTransport(handle), **options)

        self.enterContext(patch.object(service, "PsychoAnalyzer", analyzer))
        self.enterContext(patch.object(service, "allowance", DailyAllowance()))
        self.headers = {"X-Guest-Token": self.info()["hashed"]}

    def info(self):
        response = self.client.get("/guest_verification")
        self.assertIsNone(response.headers.get("Set-Cookie"))
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        return response.json

    def post(self, **fields):
        return self.client.post(
            "/analyze",
            json={"text": "A fictional walk", **fields},
            headers=self.headers,
        )

    def test_limit_and_personal(self):
        self.assertEqual(self.info()["remaining"], 10)
        self.assertEqual(
            self.client.post("/analyze", json={"text": "test"}).status_code, 403
        )
        self.assertEqual(self.post(text=" ").status_code, 400)
        for n in range(10):
            self.assertEqual(
                self.post(provider="shared" if n % 2 else "backup").status_code, 200
            )
            self.assertEqual(self.info()["remaining"], 9 - n)
        self.client = self.main.app.test_client()
        self.assertEqual(self.info()["hashed"], self.headers["X-Guest-Token"])
        self.assertEqual(self.post().status_code, 429)
        self.assertEqual(len(self.requests), 10)
        self.assertEqual(self.post(provider="personal").status_code, 400)
        self.assertEqual(
            self.post(provider="personal", api_key="personal-secret").status_code, 200
        )
        self.assertEqual(
            self.requests[-1].headers["authorization"], "Bearer personal-secret"
        )
        self.assertEqual(self.info()["remaining"], 0)
        self.fail = True
        self.assertEqual(
            self.post(provider="personal", api_key="personal-secret").status_code, 503
        )
        self.assertEqual(len(self.requests), 12)

    def test_shared_override_and_aggregate_privacy(self):
        with tempfile.TemporaryDirectory() as tmp, patch("base_ai.shared.Path", return_value=Path(tmp)):
            key = "fixture-override-secret"
            self.assertTrue(shared.configure("Gemini", "save", key))
            self.assertEqual(self.post().status_code, 200)
            self.assertEqual(self.requests[-1].headers["authorization"], "Bearer " + key)
            self.assertTrue(shared.configure("Gemini", "pause", ""))
            self.assertNotIn("Gemini", self.info()["providers"])
            self.assertEqual(self.post().status_code, 200)
            self.assertEqual(self.requests[-1].headers["authorization"], "Bearer shared-backup")
            self.fail = True
            self.assertEqual(self.post().status_code, 503)
            usage = shared.overview()["usage"]
            self.assertEqual(sum(row["completed"] for row in usage), 2)
            self.assertEqual(sum(row["failed"] for row in usage), 2)
            self.post(provider="personal", api_key="personal-secret")
            self.assertEqual(shared.overview()["usage"], usage)
            for secret in (key, "personal-secret", "A fictional walk", self.headers["X-Guest-Token"]):
                self.assertNotIn(secret.encode(), (Path(tmp) / "shared.sqlite3").read_bytes())
                self.assertNotIn(secret, json.dumps(shared.overview()))

    def test_failure_refund_and_no_journal_storage(self):
        before = {p: p.read_bytes() for p in Path(".").rglob("*") if p.is_file() and p != Path(".psychoai/shared.sqlite3")}
        self.assertEqual(self.client.get("/guest").status_code, 200)
        self.fail = True
        self.assertEqual(self.post().status_code, 503)
        self.assertEqual(len(self.requests), 3)
        self.assertEqual(self.info()["remaining"], 10)
        self.fail = False
        self.headers["Accept"] = "application/x-ndjson"
        result = self.post(sleep_hours=0)
        events = [json.loads(line) for line in result.response]
        self.assertEqual(events[-1]["result"]["trigger_words"], ["walk"])
        self.assertEqual(self.info()["remaining"], 9)
        self.assertEqual(
            self.post(provider="personal", api_key="personal-secret").status_code, 200
        )
        self.assertEqual(
            self.main.conn.execute("SELECT count(*) FROM history").fetchone()[0], 0
        )
        self.assertEqual(
            self.main.conn.execute("SELECT count(*) FROM users").fetchone()[0], 0
        )
        self.assertEqual(
            before, {p: p.read_bytes() for p in Path(".").rglob("*") if p.is_file() and p != Path(".psychoai/shared.sqlite3")}
        )

    def test_parallel_and_rollover(self):
        counter = DailyAllowance()
        first = ("2026-01-01", "a")
        with ThreadPoolExecutor(max_workers=12) as pool:
            left = list(pool.map(lambda _: counter.remaining(first, True), range(30)))
        self.assertEqual(sorted(n for n in left if n is not None), list(range(10)))
        self.assertEqual(counter.remaining(("2026-01-02", "b")), 10)
        self.assertEqual(counter.counts, {})

    def test_network(self):
        for remote, result in [("127.0.0.2", 403), ("127.0.0.1", 200)]:
            response = self.client.post(
                "/analyze",
                json={"text": "sample"},
                environ_overrides={"REMOTE_ADDR": remote},
                headers={**self.headers, "X-Forwarded-For": "192.0.2.1"},
            )
            self.assertEqual(response.status_code, result)
