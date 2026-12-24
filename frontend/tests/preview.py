"""Launch an isolated local Flask server for the browser smoke test."""
import os
from pathlib import Path
import sys
import tempfile
import threading
from cryptography.fernet import Fernet
from werkzeug.serving import make_server

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root))
with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    os.environ.update(FERNET_KEY=Fernet.generate_key().decode(), GOOGLE_CLIENT_ID="test.invalid")
    import main
    from base_ai.psycho import PsychoAnalysisResult

    class SampleAnalyzer:
        def __init__(self, api_key):
            assert api_key == 'local-example-key'

        def analyze(self, text):
            assert "headache" in text and "Sleep hours: 7" in text
            return PsychoAnalysisResult(
                anxiety=3, depression=2, stress=5, trigger_words=['اجتماع', 'تأخير'],
                risk_level="Low", advice="كتبت عن الاجتماع الذي شغل بالك اليوم. فكّر فيما ساعدك على الشعور بالهدوء.",
                need_doctor=False, doctor_recommendation="خصّص بعض الوقت للمشي.",
                actionable_tasks=["اكتب فكرة للغد", "تحدّث مع صديق"]
            )

    main.PsychoAnalyzer = SampleAnalyzer
    main.id_token.verify_oauth2_token = lambda *args, **kwargs: dict(name="Demo Google",email="demo-google@example.org")
    main.app.config.update(TESTING=True)
    with main.app.test_client() as client:
        with client.session_transaction() as session:
            session['admin_logged_in'] = True
        seed = client.get_cookie('session').value
    with make_server('127.0.0.1', 0, main.app) as server:
        print(server.server_port, seed, flush=True)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        sys.stdin.readline()
        server.shutdown()
    main.conn.close()
