import json
import os
import unittest
from unittest.mock import patch

import httpx

from base_ai.psycho import AnalysisUnavailable, PsychoAnalyzer, diagram

FLOW = 'flowchart TD\nA["A walk"] --> B["Quiet time"]\nB --> C["Write a note"]'
SAMPLE = dict(
    mermaid=FLOW,
    advice="It sounds like a walk gave you room to think about your day.",
    anxiety=1,
    stress=2,
    depression=0,
    risk_level="Low",
    trigger_words=[],
    need_doctor=False,
    doctor_recommendation="Take a short break.",
    actionable_tasks=["Write a note", "Choose a time"],
)


def stream(*parts, done=True):
    lines = [
        "data: " + json.dumps({"choices": [{"delta": {"content": part}}]})
        for part in parts
    ]
    if done:
        lines.append("data: [DONE]")
    return httpx.Response(200, content="\n\n".join(lines) + "\n\n")


@patch.dict(
    os.environ, {"GROQ_API_KEY": "second", "CEREBRAS_API_KEY": "third"}, clear=True
)
class AnalysisTests(unittest.TestCase):
    def run_chain(self, *responses, fallback=True):
        self.requests = []
        remaining = iter(responses)

        def respond(request):
            self.requests.append(request)
            response = next(remaining)
            if isinstance(response, Exception):
                raise response
            return response

        return PsychoAnalyzer(
            "first", allow_fallback=fallback, transport=httpx.MockTransport(respond)
        )

    def test_partial_and_retry(self):
        raw = json.dumps(SAMPLE)
        split = raw.index("\\nB")
        analyzer = self.run_chain(
            stream('{"advice":"first draft', done=False),
            httpx.Response(429, text="private upstream detail"),
            stream(raw[:split], raw[split:-12], raw[-12:]),
        )
        events = list(analyzer.stream("example"))
        self.assertEqual(
            [e["provider"] for e in events if e["type"] == "start"],
            ["Gemini", "Groq", "Cerebras"],
        )
        self.assertEqual(
            [req.headers["authorization"] for req in self.requests],
            ["Bearer first", "Bearer second", "Bearer third"],
        )
        self.assertTrue(any(e.get("mermaid") == FLOW.split("\nB")[0] for e in events))
        self.assertEqual(events[-1]["result"].mermaid, FLOW)
        self.assertEqual(events[-1]["result"].advice, SAMPLE["advice"])
        for request in self.requests:
            payload = json.loads(request.content)
            self.assertTrue(payload["stream"])
            self.assertEqual(
                payload["messages"][1], {"role": "user", "content": "example"}
            )

    def test_text_only_stream(self):
        raw = json.dumps(dict(SAMPLE, mermaid=""))
        split = raw.index("room")
        analyzer = self.run_chain(stream(raw[:split], raw[split:]))
        events = list(analyzer.stream("I went for a walk today."))
        previews = [e for e in events if e["type"] == "preview"]
        self.assertTrue(previews[0]["advice"])
        self.assertTrue(all(e["mermaid"] == "" for e in previews))
        self.assertEqual(events[-1]["result"].mermaid, "")
        self.assertEqual(events[-1]["result"].advice, SAMPLE["advice"])

    def test_no_consent(self):
        analyzer = self.run_chain(httpx.Response(500), fallback=False)
        with self.assertRaises(AnalysisUnavailable):
            analyzer.analyze("example")
        self.assertEqual(len(self.requests), 1)

    def test_invalid_then_success(self):
        analyzer = self.run_chain(
            stream(json.dumps(dict(SAMPLE, stress=11))), stream(json.dumps(SAMPLE))
        )
        self.assertEqual(analyzer.analyze("example").stress, 2)
        self.assertEqual(len(self.requests), 2)

    def test_exhausted(self):
        analyzer = self.run_chain(
            httpx.ReadTimeout("private"),
            stream("invalid"),
            stream(json.dumps(SAMPLE), done=False),
        )
        with self.assertRaises(AnalysisUnavailable) as error:
            analyzer.analyze("example")
        self.assertNotIn("private", str(error.exception))
        self.assertEqual(len(self.requests), 3)

    def test_diagram_subset(self):
        for source in [
            FLOW + '\nclick A "link"',
            FLOW.replace("A walk", "<img>"),
            FLOW.replace("A walk", "%%{init}%%"),
            FLOW[:18],
        ]:
            self.assertEqual(diagram(source), "")
        self.assertTrue(diagram(FLOW.replace("A walk", "وقت هادئ")))

    def test_missing_provider_and_cancel(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
            analyzer = self.run_chain(httpx.Response(503), stream(json.dumps(SAMPLE)))
            events = analyzer.stream("example")
            self.assertEqual(next(events)["provider"], "Gemini")
            self.assertEqual(next(events)["provider"], "Cerebras")
            events.close()
            self.assertEqual(len(self.requests), 1)


if __name__ == "__main__":
    unittest.main()
