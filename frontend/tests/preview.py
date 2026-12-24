"""Launch an isolated local Flask server for the browser smoke test."""

import os
import json
import time
import httpx
from pathlib import Path
import sys
import tempfile
import threading
import secrets
from werkzeug.security import generate_password_hash
from cryptography.fernet import Fernet
from werkzeug.serving import make_server

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root))
with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    os.environ.update(
        PYTHON_DOTENV_DISABLED="1",
        FERNET_KEY=Fernet.generate_key().decode(),
        GOOGLE_CLIENT_ID="test.invalid",
    )
    import main
    from base_ai.psycho import PsychoAnalysisResult

    from base_ai.psycho import PsychoAnalyzer
    import base_ai.service as service

    os.environ.update(
        GEMINI_API_KEY="fixture-primary",
        GROQ_API_KEY="fixture-groq",
        CEREBRAS_API_KEY="fixture-cerebras",
    )

    class SampleStream(httpx.SyncByteStream):
        def __iter__(self):
            sample = PsychoAnalysisResult(
                anxiety=3,
                depression=2,
                stress=5,
                trigger_words=["اجتماع", "تأخير"],
                risk_level="Low",
                advice="كتبت عن الاجتماع الذي شغل بالك اليوم. فكّر فيما ساعدك على الشعور بالهدوء.",
                need_doctor=False,
                doctor_recommendation="خصّص بعض الوقت للمشي.",
                actionable_tasks=["اكتب فكرة للغد", "تحدّث مع صديق"],
            )
            content = json.dumps(
                {
                    "mermaid": 'flowchart TD\nA["اجتماع الغد"] --> B["وقت للتحضير"]\nB --> C["كتابة سؤال"]',
                    **sample.model_dump(exclude={"mermaid"}),
                },
                ensure_ascii=False,
            )
            for offset in range(0, len(content), 12):
                chunk = {
                    "choices": [{"delta": {"content": content[offset : offset + 12]}}]
                }
                yield ("data: " + json.dumps(chunk) + "\n\n").encode()
                time.sleep(0.04)
            yield b"data: [DONE]\n\n"

    def simulate(request):
        message = json.loads(json.loads(request.content)["messages"][1]["content"])

        if (
            message.get("text") == "Try fallback"
            or message.get("message") == "Try fallback"
        ):
            if request.url.host.startswith("generativelanguage"):
                return httpx.Response(429)
            if request.url.host == "api.groq.com":
                return httpx.Response(
                    200, text='data: {"choices":[{"delta":{"content":"broken"}}]}\n\n'
                )
        return httpx.Response(200, stream=SampleStream())

    def analyzer(api_key, **options):
        assert api_key in (
            "local-example-key",
            "fixture-primary",
            "",
        ) or api_key.startswith(("AIza", "AQ."))
        return PsychoAnalyzer(
            api_key, transport=httpx.MockTransport(simulate), **options
        )

    service.PsychoAnalyzer = analyzer
    main.id_token.verify_oauth2_token = lambda *args, **kwargs: dict(
        name="Demo Google", email="demo-google@example.org", email_verified=True, sub="fixture-google"
    )
    password = secrets.token_urlsafe(24)
    main.app.config.update(TESTING=True, ADMIN_EMAIL="admin@example.org",
                           ADMIN_PASSWORD_HASH=generate_password_hash(password))
    if "--admin" in sys.argv:
        names = ["Nora Rivers", "Mona Ali", "آدم خالد", "Leila Stone", "نور أحمد"]
        with main.conn:
            main.conn.executemany(
                "INSERT INTO users(full_name,email,password) VALUES(?,?,?)",
                [(names[i % 5], f"reader{i}@example.org", None if i % 3 == 0 else "disabled")
                 for i in range(25)],
            )
    with make_server("127.0.0.1", 0, main.app, threaded=True) as server:
        print(server.server_port, password, flush=True)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        sys.stdin.readline()
        server.shutdown()
    main.conn.close()
