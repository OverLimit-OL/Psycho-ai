from flask import abort, g, Flask, render_template, redirect, request, session, make_response, jsonify, flash
from flask_session import Session
from datetime import timedelta
from functools import wraps
from threading import Lock
import hashlib
import json
from pathlib import Path
from flask import url_for
import sqlite3, os, uuid, re, csv, io
from dotenv import load_dotenv
from werkzeug.security import check_password_hash, generate_password_hash
from base_ai.service import service
from base_ai import shared
from flask_wtf import CSRFProtect
from flask_wtf.csrf import CSRFError
from google.oauth2 import id_token
from google.auth.transport import requests
from google.auth.exceptions import GoogleAuthError
import logging
import ssl
import smtplib
import time
from email.message import EmailMessage
from itsdangerous import URLSafeTimedSerializer, BadData



if os.getenv("PYTHON_DOTENV_DISABLED") != "1":
    load_dotenv(Path(__file__).with_name(".env.local"))
load_dotenv()

conn = sqlite3.connect('iv_moha_2FK.db', check_same_thread=False)
conn.row_factory = sqlite3.Row
db = conn.cursor()

db.execute('''CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT,
    state TEXT,
    sec_key TEXT
)''')

db.execute('''CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    anxiety INTEGER,
    stress INTEGER,
    depression INTEGER,
    trigger_words TEXT,
    danger TEXT,
    advice TEXT,
    inneed INTEGER,
    recommend TEXT,
    tasks TEXT,
    date TEXT,
    user_id INTEGER,
    day TEXT,
    usr_req TEXT,
    cht_rr_tk TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
)''')

db.execute("""CREATE TABLE IF NOT EXISTS account_sessions (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    workspace TEXT NOT NULL UNIQUE,
    revision INTEGER NOT NULL DEFAULT 0,
    requested INTEGER NOT NULL DEFAULT 0,
    legacy_owner TEXT,
    google_sub TEXT UNIQUE
)""")
# Only pre-existing accounts may claim browser records keyed by an old email.
# Accounts created after this migration are always assigned a random namespace.
db.execute("""INSERT OR IGNORE INTO account_sessions(user_id, workspace, legacy_owner)
           SELECT id, lower(hex(randomblob(16))), email FROM users""")
conn.commit()
conn.execute("PRAGMA foreign_keys=ON")

app = Flask(__name__)
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_TYPE"] = "filesystem"
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY') or str(uuid.uuid4())
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=30)
Session(app)
csrf = CSRFProtect(app)
# The reflection API uses its own non-cookie challenge header.
csrf.exempt(service)
app.register_blueprint(service)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")


app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=os.getenv("SESSION_COOKIE_SECURE") == "1"
)


@app.route('/')
def main():
    if "concept" in request.args:
        return redirect(url_for("main", **{k: vs for k, vs in request.args.lists() if k != "concept"}))
    return render_template("home.html")

ACCOUNT = "/settings?section=account"


def account_db():
    if "account_db" not in g:
        g.account_db = sqlite3.connect("iv_moha_2FK.db")
        g.account_db.row_factory = sqlite3.Row
        g.account_db.execute("PRAGMA foreign_keys=ON")
    return g.account_db


@app.teardown_appcontext
def close_account_db(error):
    connection = g.pop("account_db", None)
    if connection is not None:
        connection.close()


@app.before_request
def current_account():
    g.user = None
    if request.endpoint == "static" or request.blueprint == service.name:
        return
    if session.get("user_id"):
        g.user = account_db().execute(
            """SELECT users.*, workspace, revision, legacy_owner FROM users
               JOIN account_sessions ON users.id=account_sessions.user_id
               WHERE users.id=? AND revision=?""",
            (session["user_id"], session.get("revision")),
        ).fetchone()
        if not g.user:
            session.clear()


@app.after_request
def private_account(response):
    if request.endpoint != "static" and request.blueprint != service.name:
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "same-origin"
        if "user_id" in request.cookies:
            response.delete_cookie("user_id")
    return response


def sign_in(user_id, remember=False):
    connection = account_db()
    with connection:
        connection.execute(
            "INSERT OR IGNORE INTO account_sessions(user_id,workspace) VALUES(?,?)",
            (user_id, uuid.uuid4().hex),
        )
        revision = connection.execute(
            "SELECT revision FROM account_sessions WHERE user_id=?", (user_id,)
        ).fetchone()[0]
    session.clear()
    session.update(user_id=user_id, revision=revision)
    session.permanent = remember
    app.session_interface.regenerate(session)


@app.get("/dashboard")
@app.get("/settings")
@app.get("/guest")
@app.get("/write")
@app.get("/new-entry")
@app.get("/calendar")
@app.get("/insights")
@app.get("/templates")
@app.get("/reports")
@app.get("/memories")
@app.get("/history")
def guest_workspace(view=None):
    user = g.user
    path = request.path[1:]
    if user and path == "guest":
        return redirect("/dashboard")
    view = view or {"guest": "dashboard", "history": "archive"}.get(path, path)
    props = dict(staticPreview=True, liveAI=True)
    if user:
        props.update(account=True, passwordLogin=bool(user["password"]))
    return render_template(
        "shell.html", view=view, props=props,
        name=user["full_name"] if user else "Guest",
        email=user["email"] if user else "",
    )


@app.get("/test")
def test():
    return redirect("/login")


@app.get("/licenses")
def licenses():
    notices = Path(app.static_folder, "landing", "notices.json")
    return render_template("shell.html", view="licenses", props=json.loads(notices.read_text()))


@app.get("/help")
@app.get("/privacy")
def information():
    return render_template("shell.html", view=request.path[1:])


@app.get("/setup-api-key")
def setup_api_key():
    return redirect("/settings?section=ai&key=1")


@app.get("/account/history")
def account_history():
    if not g.user:
        return redirect("/login")
    rows = account_db().execute(
        "SELECT * FROM history WHERE user_id=? ORDER BY id DESC", (g.user["id"],)
    ).fetchall()
    return render_template("history.html", name=g.user["full_name"], email=g.user["email"], sessions=rows)


@app.route("/<x>/chat", methods=["GET", "POST"])
def chat(x):
    if x == "n":
        if g.user:
            return render_template("chat.html", name=g.user["full_name"], email=g.user["email"])
        return redirect("/write?new=1")
    if x != "p":
        return abort(404)
    if g.user:
        row = account_db().execute(
            "SELECT * FROM history WHERE user_id=? AND cht_rr_tk=?",
            (g.user["id"], request.args.get("chpaV1")),
        ).fetchone()
        if row:
            return render_template("chat.html", name=g.user["full_name"], email=g.user["email"], data=row)
    return guest_workspace("reader")


def validate_profile(name, email):
    if len(name) < 3:
        return "Name must be at least 3 characters"
    if len(name) > 60 or not all(c.isalpha() or c in " -'’" for c in name) or not any(c.isalpha() for c in name):
        return "Name must contain letters only"
    if len(email) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return "Invalid email format"


def password_matches(user):
    value = request.form.get("current_password", "")
    return bool(user["password"] and len(value) <= 512 and check_password_hash(user["password"], value))


def valid_password(value):
    return (8 <= len(value) <= 512 and re.search("[A-Z]", value)
            and re.search("[0-9]", value) and re.search(r"[^\w\s]|_", value))


@app.errorhandler(CSRFError)
def expired_form(error):
    if (request.endpoint or "").startswith("admin_"):
        flash("Expired form", "error")
        return redirect("/admin-login")
    if request.endpoint in ("edit", "change_password", "logout", "login", "register", "forgot_password", "reset_password"):
        flash("Expired form", "error")
        if session.get("user_id"):
            # Reload the current identity and issue a fresh form token.
            return redirect(ACCOUNT)
        return render_template("login.html", cli_id=GOOGLE_CLIENT_ID, recovery=recovery_enabled()), 400
    return jsonify(success=False, error="expired_form"), 400


def problem(message, path=ACCOUNT):
    flash(message, "error")
    return redirect(path)


@app.route("/register", methods=["POST", "GET"])
def register():
    if g.user:
        return redirect("/dashboard")
    if request.method == "GET":
        return render_template("register.html", cli_id=GOOGLE_CLIENT_ID)
    name = request.form.get("name", "").strip()
    email = request.form.get("email", "").strip().lower()
    password = request.form.get("password", "")
    error = validate_profile(name, email)
    if error:
        return problem(error, "/register")
    if not valid_password(password):
        return problem("Password must meet requirements", "/register")
    if not request.form.get("terms"):
        return problem("Accept terms", "/register")
    connection = account_db()
    hashed = generate_password_hash(password)
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            if connection.execute("SELECT 1 FROM users WHERE email=? COLLATE NOCASE", (email,)).fetchone():
                return problem("This email already exists", "/register")
            if connection.execute("SELECT 1 FROM users WHERE full_name=?", (name,)).fetchone():
                return problem("This name already exists", "/register")
            uid = connection.execute("INSERT INTO users(full_name,email,password) VALUES(?,?,?)", (name, email, hashed)).lastrowid
            connection.execute("INSERT INTO account_sessions(user_id,workspace) VALUES(?,?)", (uid,uuid.uuid4().hex))
    except sqlite3.IntegrityError:
        return problem("This email already exists", "/register")
    flash("Account Created Successfully", "success")
    return redirect("/login")


@app.route("/login", methods=["POST", "GET"])
def login():
    if g.user:
        return redirect("/dashboard")
    if request.method == "GET":
        return render_template("login.html", cli_id=GOOGLE_CLIENT_ID, recovery=recovery_enabled())
    email = request.form.get("email", "").strip()
    user = account_db().execute(
        "SELECT id,password FROM users WHERE email=? COLLATE NOCASE ORDER BY email=? DESC", (email,email)
    ).fetchone()
    password = request.form.get("password", "")
    if user and user["password"] and len(password) <= 512 and check_password_hash(user["password"], password):
        sign_in(user["id"], request.form.get("remember") == "on")
        return redirect("/dashboard")
    return problem("Invalid credentials", "/login")


@app.post("/edit")
def edit():
    user = g.user
    if not user:
        return redirect("/login")
    name = request.form.get("name", "").strip()
    email = request.form.get("email", user["email"]).strip()
    error = validate_profile(name, email)
    if error:
        return problem(error)
    if email != user["email"]:
        if not password_matches(user):
            return problem("Incorrect password")
        email = email.lower()
    connection = account_db()
    with connection:
        connection.execute("BEGIN IMMEDIATE")
        if connection.execute("SELECT 1 FROM users WHERE email=? COLLATE NOCASE AND id<>?", (email,user["id"])).fetchone():
            return problem("This email already exists")
        if name != user["full_name"] and connection.execute("SELECT 1 FROM users WHERE full_name=? AND id<>?", (name,user["id"])).fetchone():
            return problem("This name already exists")
        connection.execute("UPDATE users SET full_name=?, email=? WHERE id=?", (name,email,user["id"]))
        if email != user["email"]:
            connection.execute("UPDATE account_sessions SET revision=revision+1 WHERE user_id=?", (user["id"],))
    if email != user["email"]:
        sign_in(user["id"], session.permanent)
    flash("Profile updated successfully", "success")
    return redirect(ACCOUNT)


def recovery_enabled():
    return bool(os.getenv("SMTP_HOST") and os.getenv("SMTP_FROM")
                and os.getenv("PUBLIC_URL", "").startswith("https://"))


def reset_serializer():
    return URLSafeTimedSerializer(app.secret_key, salt="account-reset-v1")


def send_reset(email, token):
    message = EmailMessage()
    message["From"] = os.environ["SMTP_FROM"]
    message["To"] = email
    message["Subject"] = "PsychoAI · Reset password / إعادة تعيين كلمة المرور"
    link = os.environ["PUBLIC_URL"].rstrip("/") + "/reset-password#" + token
    message.set_content("Reset your password within 15 minutes. Ignore this if you did not request it.\n"
                        "لتغيير كلمة المرور خلال ١٥ دقيقة، افتح الرابط. تجاهل الرسالة إن لم تطلبها.\n" + link)
    with smtplib.SMTP_SSL(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "465")),
                          timeout=10, context=ssl.create_default_context()) as smtp:
        if os.getenv("SMTP_USER"):
            smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        smtp.send_message(message)


@app.post("/forgot-password")
def forgot_password():
    if not recovery_enabled() or g.user:
        return redirect("/login")
    connection = account_db()
    user = connection.execute(
        "SELECT id,email FROM users WHERE email=? COLLATE NOCASE AND password IS NOT NULL",
        (request.form.get("email", "").strip(),),
    ).fetchone()
    if user:
        with connection:
            connection.execute("INSERT OR IGNORE INTO account_sessions(user_id,workspace) VALUES(?,?)",
                               (user["id"], uuid.uuid4().hex))
            changed = connection.execute(
                """UPDATE account_sessions SET requested=? WHERE user_id=? AND requested < ?""",
                (int(time.time()), user["id"], int(time.time()) - 120),
            )
            meta = connection.execute("SELECT revision FROM account_sessions WHERE user_id=?", (user["id"],)).fetchone()
        if changed.rowcount:
            try:
                send_reset(user["email"], reset_serializer().dumps([user["id"], meta["revision"]]))
            except (OSError, smtplib.SMTPException, ValueError, KeyError):
                app.logger.warning("Password recovery mail unavailable")
    flash("Recovery requested", "info")
    return redirect("/login")


@app.route("/reset-password", methods=["GET", "POST"])
def reset_password():
    if g.user or not recovery_enabled():
        return redirect("/login")
    if request.method == "GET":
        return render_template("shell.html", view="login", props=dict(reset=True))
    try:
        uid, revision = reset_serializer().loads(request.form.get("token", ""), max_age=900)
    except BadData:
        return problem("Expired reset", "/login")
    password = request.form.get("new_password", "")
    if not valid_password(password) or password != request.form.get("confirmation"):
        return problem("Password must match and meet requirements", "/login")
    if not replace_password(uid, password, revision):
        return problem("Expired reset", "/login")
    flash("Password changed", "success")
    return redirect("/login")


def replace_password(user_id, password, revision):
    hashed = generate_password_hash(password)
    connection = account_db()
    with connection:
        changed = connection.execute(
            "UPDATE account_sessions SET revision=revision+1 WHERE user_id=? AND revision=?",
            (user_id, revision),
        )
        if not changed.rowcount:
            return False
        connection.execute("UPDATE users SET password=? WHERE id=?", (hashed,user_id))
    return True


@app.post("/change-password")
def change_password():
    user = g.user
    if not user:
        return redirect("/login")
    if not password_matches(user):
        return problem("Incorrect password")
    password = request.form.get("new_password", "")
    if not valid_password(password) or password != request.form.get("confirmation"):
        return problem("Password must match and meet requirements")
    if not replace_password(user["id"], password, user["revision"]):
        return redirect("/login")
    sign_in(user["id"], session.permanent)
    flash("Password changed", "success")
    return redirect(ACCOUNT)


@app.get("/account/session")
def account_session():
    return jsonify(workspace=g.user["workspace"] if g.user else None)


@app.post("/logout")
def logout():
    session.clear()
    return redirect("/")


@app.post("/delete-ac")
def delete_account():
    user = g.user
    if not user:
        return redirect("/login")
    if request.form.get("confirm") not in ("DELETE", "حذف"):
        return problem("Confirm deletion")
    if user["password"] and not password_matches(user):
        return problem("Incorrect password")
    connection = account_db()
    with connection:
        connection.execute("DELETE FROM history WHERE user_id=?", (user["id"],))
        connection.execute("DELETE FROM users WHERE id=?", (user["id"],))
    session.clear()
    return jsonify(success=True)


@app.post("/google-register")
@app.post("/google-login")
def google_register_login():
    if not GOOGLE_CLIENT_ID or g.user:
        return jsonify(success=False), 400
    try:
        claims = id_token.verify_oauth2_token(
            (request.get_json(silent=True) or {}).get("credential", ""),
            requests.Request(), GOOGLE_CLIENT_ID, clock_skew_in_seconds=10,
        )
        if claims.get("email_verified") is not True or not claims.get("sub"):
            raise ValueError()
        email = claims["email"].strip().lower()
        name = "".join(c for c in claims.get("name", "") if c.isalpha() or c == " ").strip()[:60]
        if len(name) < 3:
            name = "PsychoAI"
        connection = account_db()
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            linked = connection.execute("SELECT user_id FROM account_sessions WHERE google_sub=?", (claims["sub"],)).fetchone()
            if linked:
                user_id = linked["user_id"]
            else:
                user = connection.execute("SELECT id,password FROM users WHERE email=? COLLATE NOCASE", (email,)).fetchone()
                if user:
                    if user["password"] or connection.execute(
                        "SELECT 1 FROM account_sessions WHERE user_id=? AND google_sub IS NOT NULL",
                        (user["id"],),
                    ).fetchone():
                        return jsonify(success=False), 409
                    user_id = user["id"]
                else:
                    user_id = connection.execute("INSERT INTO users(full_name,email) VALUES(?,?)", (name,email)).lastrowid
                connection.execute(
                    """INSERT INTO account_sessions(user_id,workspace,google_sub) VALUES(?,?,?)
                       ON CONFLICT(user_id) DO UPDATE SET google_sub=excluded.google_sub""",
                    (user_id,uuid.uuid4().hex,claims["sub"]),
                )
        sign_in(user_id)
        return jsonify(success=True, redirect_url="/dashboard")
    except (OSError, GoogleAuthError):
        return jsonify(success=False), 503
    except (ValueError, KeyError, TypeError, AttributeError, sqlite3.IntegrityError):
        return jsonify(success=False), 400

def csv_text(value):
    if value and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


@app.route('/download_history')
def download_history():
    id = session.get('user_id')
    if not id:
        return redirect('/login')
    

    sessions = account_db().execute('SELECT * FROM history WHERE user_id = ? ORDER BY id DESC', (id,)).fetchall()
    

    output = io.StringIO()
    writer = csv.writer(output)
    

    writer.writerow(['Date', 'Day', 'Anxiety', 'Stress', 'Depression', 'Risk Level', 'User Request', 'Advice'])
    

    for s in sessions:
        writer.writerow([
            s['date'], 
            s['day'], 
            s['anxiety'], 
            s['stress'], 
            s['depression'], 
            s['danger'], 
            csv_text(s['usr_req']),
            csv_text(s['advice'])
        ])
        
    output.seek(0)
    
    resp = make_response(output.getvalue())
    resp.headers["Content-Disposition"] = "attachment; filename=history.csv"
    resp.headers["Content-type"] = "text/csv"
    return resp


# One operator, configured outside the repository. Ignore legacy boolean sessions.
app.config.update(
    ADMIN_EMAIL=os.getenv("ADMIN_EMAIL", "").strip().lower(),
    ADMIN_PASSWORD_HASH=os.getenv("ADMIN_PASSWORD_HASH", ""),
)
# Opt-in development proxy. Only forward local admin requests, before
# Flask opens an unrelated user session. Explicit admin settings take precedence.
if (os.getenv("PSYCHOAI_LOCAL_ADMIN") == "1"
        and not app.config["ADMIN_EMAIL"] and not app.config["ADMIN_PASSWORD_HASH"]):
    from werkzeug.middleware.http_proxy import ProxyMiddleware

    class LocalAdmin(ProxyMiddleware):
        def __call__(self, environ, start_response):
            path = environ["PATH_INFO"]
            if (environ.get("REMOTE_ADDR") in ("127.0.0.1", "::1")
                    and environ.get("SERVER_PORT") != "5196"
                    and re.fullmatch(r"(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?",
                                     environ.get("HTTP_HOST", ""))
                    and re.fullmatch(r"/admin-(login|dashboard|users|keys|logout|delete-user/[0-9]+)", path)):
                return self.proxy_to(self.targets["/admin/"], path, "")(environ, start_response)
            return self.app(environ, start_response)

    app.wsgi_app = LocalAdmin(app.wsgi_app, {
        "/admin/": {"target": "http://127.0.0.1:5196", "host": None}
    })

_admin_failures = {}
_admin_lock = Lock()


def admin_identity():
    email, digest = app.config["ADMIN_EMAIL"], app.config["ADMIN_PASSWORD_HASH"]
    if email and digest.startswith(("scrypt:", "pbkdf2:")) and digest.count("$") == 2:
        return hashlib.sha256(f"{email}\0{digest}".encode()).hexdigest()
    return None


def admin_active():
    identity = admin_identity()
    return bool(identity and session.get("admin_identity") == identity
                and time.time() < session.get("admin_until", 0))


def admin_required(handler):
    @wraps(handler)
    def protected(*args, **kwargs):
        if not admin_active():
            if session.pop("admin_identity", None):
                session.clear()
                flash("Admin expired", "error")
            return redirect("/admin-login")
        return handler(*args, **kwargs)
    return protected


def admin_password_ok(email):
    # Both login and destructive actions use the same per-address budget.
    address = request.remote_addr
    now = time.monotonic()
    with _admin_lock:
        for ip, (_, until) in list(_admin_failures.items()):
            if until <= now:
                del _admin_failures[ip]
        attempts, until = _admin_failures.get(address, (0, now + 300))
        if attempts >= 5:
            flash("Admin wait", "error")
            return False
        _admin_failures[address] = (attempts + 1, until)
    password = request.form.get("password", "")
    try:
        valid = (0 < len(password) <= 512 and
                 check_password_hash(app.config["ADMIN_PASSWORD_HASH"], password))
    except ValueError:
        valid = False
    if valid and email.strip().lower() == app.config["ADMIN_EMAIL"]:
        with _admin_lock:
            _admin_failures.pop(address, None)
        return True
    flash("Invalid credentials", "error")
    return False


@app.route("/admin-login", methods=["GET", "POST"])
def admin_login():
    if admin_active():
        return redirect("/admin-dashboard")
    identity = admin_identity()
    if request.method == "GET" or not identity:
        return render_template("admin_login.html", props={"adminEnabled": bool(identity)})
    if not admin_password_ok(request.form.get("email", "")):
        return redirect("/admin-login")
    session.clear()
    session.update(admin_identity=identity, admin_until=time.time() + 1800)
    session.permanent = False
    app.session_interface.regenerate(session)
    return redirect("/admin-dashboard")


ADMIN_FIELDS = """SELECT id, full_name AS name, email,
                  CASE WHEN coalesce(password,'')='' THEN 'google'
                  ELSE 'password' END AS method FROM users"""


@app.get("/admin-dashboard")
@admin_required
def admin_dashboard():
    connection = account_db()
    counts = connection.execute(
        """SELECT count(*) AS count, count(nullif(password,'')) AS passwords,
           (SELECT count(*) FROM history) AS total FROM users"""
    ).fetchone()
    people = connection.execute(ADMIN_FIELDS + " ORDER BY id DESC LIMIT 5")
    return render_template("admin_dashboard.html", props=dict(counts, people=list(map(dict, people)), ai=shared.overview()))


@app.get("/admin-keys")
@admin_required
def admin_keys():
    return render_template("shell.html", view="admin_keys", props={"ai": shared.overview()})


@app.post("/admin-keys")
@admin_required
def admin_update_key():
    name = request.form.get("provider")
    action = request.form.get("action")
    if admin_password_ok(app.config["ADMIN_EMAIL"]):
        try:
            if shared.configure(name, action, request.form.get("key", "").strip()):
                flash("Provider updated", "success")
            else:
                flash("Provider invalid", "error")
        except sqlite3.Error:
            flash("Provider failed", "error")
    return redirect("/admin-keys")


@app.get("/admin-users")
@admin_required
def admin_users():
    query = request.args.get("q", "").strip()[:254]
    method = request.args.get("method", "")
    if method not in ("password", "google"):
        method = ""
    params = {"q": query, "method": method}
    source = f""" FROM ({ADMIN_FIELDS}) WHERE (:method='' OR method=:method)
              AND (instr(lower(name),lower(:q)) OR instr(lower(email),lower(:q)))"""
    connection = account_db()
    count = connection.execute("SELECT count(*)" + source, params).fetchone()[0]
    pages = max(1, (count + 19) // 20)
    page = min(pages, max(1, request.args.get("page", 1, type=int)))
    people = connection.execute("SELECT *" + source + " ORDER BY id DESC LIMIT 20 OFFSET :offset",
                                dict(params, offset=(page - 1) * 20))
    return render_template("admin_users.html", props=dict(
        people=list(map(dict, people)), query=query, method=method,
        count=count, page=page, pages=pages,
    ))


@app.post("/admin-delete-user/<int:user_id>")
@admin_required
def admin_delete_user(user_id):
    back = redirect(url_for("admin_users", **{
        k: request.args[k] for k in ("q", "method", "page") if request.args.get(k)
    }))
    if not admin_password_ok(app.config["ADMIN_EMAIL"]):
        return back
    connection = account_db()
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            user = connection.execute("SELECT email FROM users WHERE id=?", (user_id,)).fetchone()
            if not user or request.form.get("confirm", "").strip() != user["email"]:
                flash("Admin mismatch", "error")
                return back
            connection.execute("DELETE FROM history WHERE user_id=?", (user_id,))
            connection.execute("DELETE FROM users WHERE id=?", (user_id,))
    except sqlite3.Error:
        app.logger.exception("Admin deletion failed")
        flash("Admin failed", "error")
    else:
        flash("User deleted successfully", "success")
    return back


@app.post("/admin-logout")
def admin_logout():
    if session.get("admin_identity"):
        session.clear()
    return redirect("/admin-login")


@app.errorhandler(404)
def page_not_found(e):
    return render_template("404.html"), 404

if __name__ == '__main__':
    logging.getLogger("werkzeug").setLevel(logging.WARNING)
    app.run(debug=False)