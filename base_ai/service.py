"""Same-origin, stateless reflection API for local journals."""

import hmac
import json
import logging
import sqlite3
from . import shared
from flask import Blueprint, Response, jsonify, request
from guest_collector import DailyAllowance, GuestCollector
from .psycho import AnalysisUnavailable, PsychoAnalyzer

service = Blueprint("reflections", __name__)
allowance = DailyAllowance()


@service.after_request
def private(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


def record_usage(provider, outcome):
    try:
        shared.record(provider, outcome)
    except sqlite3.Error:
        logging.exception("Failed to record anonymous usage")


@service.get("/guest_verification")
def verify():
    guest = GuestCollector.collect()
    if not guest:
        return jsonify(error="verification_failed"), 403
    return jsonify(
        success=True,
        hashed=guest[1],
        remaining=allowance.remaining(guest),
        day=guest[0],
        providers=list(shared.resolve()[0]),
    )


@service.post("/analyze")
def analyze():
    # No ambient credentials or cookies. A same-origin client must read the
    # daily challenge and return it in a non-simple request header.
    guest = GuestCollector.collect()
    token = request.headers.get("X-Guest-Token", "")
    if (
        not guest
        or not token.isascii()
        or not hmac.compare_digest(guest[1], token)
        or request.headers.get("Sec-Fetch-Site", "same-origin")
        not in ("same-origin", "none")
    ):
        return jsonify(error="verification_failed"), 403
    if request.content_length is None or request.content_length > 128_000:
        return jsonify(error="request_too_large"), 413
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="invalid_input"), 400
    text = data.get("text", "")
    message = data.get("message", "")
    history = data.get("history", [])
    symptoms = data.get("symptoms", [])
    if (
        not isinstance(text, str)
        or not isinstance(message, str)
        or not (text.strip() or message.strip())
        or len(text) + len(message) > 20000
        or not isinstance(history, list)
        or len(history) > 6
        or any(
            not isinstance(turn, dict)
            or any(
                not isinstance(turn.get(k), str) or len(turn[k]) > 2000
                for k in ("user", "assistant")
            )
            for turn in history
        )
        or not isinstance(symptoms, list)
        or len(symptoms) > 12
        or any(not isinstance(s, str) or len(s) > 80 for s in symptoms)
        or data.get("tone", "listener") not in ("listener", "questions", "practical")
        or data.get("locale", "en") not in ("ar", "en")
    ):
        return jsonify(error="invalid_input"), 400
    mode = data.get("provider", "shared")
    if mode not in ("shared", "backup", "personal"):
        return jsonify(error="invalid_provider"), 400
    personal = mode == "personal"
    if personal:
        key = data.get("api_key")
        if (
            not isinstance(key, str)
            or not key.isascii()
            or not 10 <= len(key) <= 256
            or not key.isprintable()
        ):
            return jsonify(error="missing_key"), 400
        analyzer = PsychoAnalyzer(key, allow_fallback=False)
    else:
        keys, _ = shared.resolve()
        if mode == "backup":
            keys.pop("Gemini", None)
        analyzer = PsychoAnalyzer(keys.get("Gemini", ""), shared_keys=keys, report=record_usage)
    if not analyzer.providers:
        return jsonify(error="unavailable"), 503
    context = {
        k: data[k]
        for k in (
            "text",
            "message",
            "tone",
            "locale",
            "mood",
            "sleep_hours",
            "energy_level",
            "appetite",
            "symptoms",
        )
        if k in data
    }
    context["history"] = [
        {k: turn[k] for k in ("user", "assistant")} for turn in history
    ]
    prompt = json.dumps(context, ensure_ascii=False)
    remaining = allowance.remaining(guest, reserve=not personal)
    if remaining is None:
        return jsonify(error="quota_exhausted", remaining=0), 429

    def events():
        for event in analyzer.stream(prompt):
            if event["type"] == "complete":
                result = event["result"]
                result.trigger_words = [
                    s for s in result.trigger_words if s in text or s in message
                ]
                event["result"] = result.model_dump(mode="json")
            yield {**event, "remaining": remaining}

    if "application/x-ndjson" not in request.headers.get("Accept", ""):
        try:
            for event in events():
                if event["type"] == "complete":
                    return jsonify(event["result"])
        except AnalysisUnavailable:
            if not personal:
                allowance.release(guest)
            return jsonify(error="analysis_unavailable"), 503

    def generate():
        try:
            for event in events():
                yield json.dumps(event, ensure_ascii=False) + "\n"
        except AnalysisUnavailable:
            if not personal:
                allowance.release(guest)
            yield (
                json.dumps(
                    dict(
                        type="error",
                        error="analysis_unavailable",
                        remaining=allowance.remaining(guest),
                    )
                )
                + "\n"
            )

    return Response(
        generate(), mimetype="application/x-ndjson", headers={"X-Accel-Buffering": "no"}
    )
