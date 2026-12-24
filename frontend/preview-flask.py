"""Run the local guest or account preview with the isolated admin on the same port."""
import os
from pathlib import Path
import sys

from werkzeug.middleware.http_proxy import ProxyMiddleware

root = Path(__file__).resolve().parents[1]
port = int(sys.argv[1])
if port not in (5194, 5195) or Path.cwd() == root:
    raise SystemExit("Use a dedicated runtime directory and port 5194 or 5195.")
if port == 5194:
    os.environ["PYTHON_DOTENV_DISABLED"] = "1"
sys.path.insert(0, str(root))
from main import app

if port == 5195:
    app.config["SESSION_COOKIE_NAME"] = "psychoai_local_5195"


# Dispatch before Flask opens the guest or user session. Admin cookies and
# CSRF tokens belong to the shared local admin service.
class PreviewAdmin(ProxyMiddleware):
    def __call__(self, environ, start_response):
        path = environ["PATH_INFO"]
        if path.startswith("/admin-"):
            return self.proxy_to(self.targets["/admin/"], path, "")(environ, start_response)
        return self.app(environ, start_response)


app.wsgi_app = PreviewAdmin(app.wsgi_app, {
    "/admin/": {"target": "http://127.0.0.1:5196", "host": None}
})
app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False)
