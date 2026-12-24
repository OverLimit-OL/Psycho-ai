"""Run the local guest or account preview with the isolated admin on the same port."""
import os
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
port = int(sys.argv[1])
if port not in (5000, 5194, 5195) or Path.cwd() == root:
    raise SystemExit("Use a dedicated runtime directory and port 5000, 5194 or 5195.")
if port == 5194:
    os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ["PSYCHOAI_LOCAL_ADMIN"] = "1"
sys.path.insert(0, str(root))
from main import app

if port != 5194:
    app.config["SESSION_COOKIE_NAME"] = f"psychoai_local_{port}"

app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False)
