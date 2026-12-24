"""Encrypted shared provider overrides and anonymous, daily attempt counts."""

from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sqlite3

from cryptography.fernet import Fernet, InvalidToken

NAMES = ("Gemini", "Groq", "Cerebras")


def cipher():
    try:
        return Fernet(os.environ.get("FERNET_KEY", "").encode())
    except ValueError:
        return None


@contextmanager
def database():
    directory = Path(".psychoai")
    directory.mkdir(mode=0o700, exist_ok=True)
    db = sqlite3.connect(directory / "shared.sqlite3")
    db.row_factory = sqlite3.Row
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS credentials (
                provider TEXT PRIMARY KEY, secret BLOB, paused INTEGER NOT NULL)""")
            db.execute("""CREATE TABLE IF NOT EXISTS usage (
                day TEXT, provider TEXT, completed INTEGER DEFAULT 0,
                failed INTEGER DEFAULT 0, interrupted INTEGER DEFAULT 0,
                PRIMARY KEY(day, provider))""")
            yield db
    finally:
        db.close()


def configure(name, action, key):
    if name not in NAMES:
        return False
    with database() as db:
        if action == "save":
            box = cipher()
            if not box or not (10 <= len(key) <= 256 and key.isascii()
                               and key.isprintable() and " " not in key):
                return False
            secret = box.encrypt((name + ":" + key).encode())
            db.execute("INSERT OR REPLACE INTO credentials VALUES(?,?,0)", (name, secret))
        elif action in ("pause", "resume"):
            db.execute("""INSERT INTO credentials VALUES(?,NULL,?)
                          ON CONFLICT(provider) DO UPDATE SET paused=excluded.paused""",
                       (name, action == "pause"))
        elif action == "remove":
            # Removing an override must not silently enable a server key.
            db.execute("DELETE FROM credentials WHERE provider=?", (name,))
            if os.getenv(name.upper() + "_API_KEY"):
                db.execute("INSERT INTO credentials VALUES(?,NULL,1)", (name,))
        else:
            return False
    return True


def resolve():
    """Return effective keys separately from the public admin metadata."""
    with database() as db:
        rows = {r["provider"]: r for r in db.execute("SELECT * FROM credentials")}
    keys, states = {}, []
    box = cipher()
    for name in NAMES:
        row = rows.get(name)
        key = os.getenv(name.upper() + "_API_KEY", "").strip()
        managed = bool(row and row["secret"])
        locked = False
        if managed:
            key = ""
            try:
                if box:
                    value = box.decrypt(row["secret"]).decode()
                    if value.startswith(name + ":"):
                        key = value.split(":", 1)[1]
            except InvalidToken:
                pass
            locked = not key
        paused = bool(row and row["paused"])
        if key and not paused:
            keys[name] = key
        states.append(dict(name=name, managed=managed, locked=locked, paused=paused,
                           configured=bool(key), enabled=name in keys))
    return keys, states


def today():
    return datetime.now(timezone.utc).date()


def record(provider, outcome):
    if provider not in NAMES or outcome not in ("completed", "failed", "interrupted"):
        raise ValueError("Unknown provider outcome")
    with database() as db:
        day = today()
        db.execute(f"""INSERT INTO usage(day,provider,{outcome}) VALUES(?,?,1)
                       ON CONFLICT(day,provider) DO UPDATE SET {outcome}={outcome}+1""",
                   (day.isoformat(), provider))
        db.execute("DELETE FROM usage WHERE day < ?", ((day - timedelta(days=6)).isoformat(),))


def overview():
    _, states = resolve()
    day = today()
    days = [(day - timedelta(days=i)).isoformat() for i in reversed(range(7))]
    with database() as db:
        usage = [dict(r) for r in db.execute("SELECT * FROM usage WHERE day BETWEEN ? AND ?",
                                             (days[0], days[-1]))]
    return dict(providers=states, days=days, usage=usage, canSave=bool(cipher()))
