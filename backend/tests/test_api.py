import json
import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.analyzer import analyze_text
from app.evidence import utf16_slice, validate_items
from app.routes import reset_rate_limit

client = TestClient(app)

@pytest.fixture(autouse=True)
def clean_env_and_limits(monkeypatch):
    reset_rate_limit()
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setenv("BRIEFREADY_RATE_LIMIT_PER_MIN", "30")
    monkeypatch.setenv("BRIEFREADY_MAX_BODY_BYTES", "32768")

def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "briefready-api"
    assert body["llm_configured"] is False
    assert body["provider"] == "groq"
    assert body["ai_available"] is False
    assert body["zdr_confirmed"] is False
    assert "masked copy" in body["ai_notice"]

def test_frontend_compatible_analysis_contract():
    text = "Build a modern e-commerce website with a shopping cart. Budget ₹20,000 by 2027-01-20."
    response = client.post("/analyse", json={"text": text})
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["cache-control"] == "no-store"
    body = response.json()
    assert body["engine"] == "rules-v1"
    assert body["items"]
    for item in body["items"]:
        assert {"id", "status", "topic", "quote", "start", "end", "note", "qkey", "priority", "source"} <= item.keys()

def test_all_quotes_are_exact_and_offsets_match():
    text = "Need a modern website with a booking form."
    for item in analyze_text(text):
        if item.status != "missing":
            assert utf16_slice(text, item.start, item.end) == item.quote

def test_preserves_leading_whitespace_and_utf16_emoji_offsets():
    text = "  😀 Need a website with payments."
    response = client.post("/analyse", json={"text": text})
    assert response.status_code == 200
    items = response.json()["items"]
    website = next(i for i in items if i["quote"] == "website")
    # JS UTF-16 code units: "  " (2) + "😀" (2) + " Need a " (8) = 12
    assert website["start"] == 12
    assert website["end"] == 19
    assert utf16_slice(text, website["start"], website["end"]) == "website"

def test_fixture_c_parity_and_negation_guard():
    gym = "hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs"
    items = analyze_text(gym)
    for phrase in ("site", "my gym", "online booking", "payments", "member login", "admin panel", "20 December", "15000 rs"):
        assert any(i.status == "confirmed" and phrase.lower() in (i.quote or "").lower() for i in items)
    assert any(i.qkey == "content" and i.status == "confirmed" for i in items)
    assert any(i.status == "unclear" and "feature areas" in i.note for i in items)
    assert not any(i.status == "missing" and i.qkey in ("content", "deadline", "budget") for i in items)

    negated = analyze_text("Need a website, no payments and not WordPress.")
    assert not any(i.status == "confirmed" and i.topic in ("payments", "technology") for i in negated)

def test_missing_items_have_no_quote():
    items = analyze_text("Please build something.")
    missing = [item for item in items if item.status == "missing"]
    assert missing
    assert all(item.quote is None and item.start is None and item.end is None for item in missing)

def test_blank_oversized_and_extra_fields_rejected():
    assert client.post("/analyse", json={"text": "  "}).status_code == 422
    assert client.post("/analyse", json={"text": "x" * 6001}).status_code == 422
    assert client.post("/analyse", json={"text": "website", "other": True}).status_code == 422

def test_raw_body_size_limit_returns_413(monkeypatch):
    monkeypatch.setenv("BRIEFREADY_MAX_BODY_BYTES", "64")
    res = client.post("/analyse", json={"text": "x" * 100})
    assert res.status_code == 413

def test_rate_limit_returns_429(monkeypatch):
    monkeypatch.setenv("BRIEFREADY_RATE_LIMIT_PER_MIN", "2")
    assert client.post("/analyse", json={"text": "Build a website"}).status_code == 200
    assert client.post("/analyse", json={"text": "Build a website"}).status_code == 200
    limited = client.post("/analyse", json={"text": "Build a website"})
    assert limited.status_code == 429
    assert "retry-after" in limited.headers

def test_invalid_evidence_is_dropped_including_negative_offsets():
    items = analyze_text("A website")
    forged = items[0].model_copy(update={"quote": "not in source"})
    negative = items[0].model_copy(update={"start": -7, "end": -1})
    assert validate_items([forged, negative], "A website") == []

def test_groq_success_strips_extras_rejects_fabricated_quotes_and_computes_utf16_offsets(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "test-groq-key-placeholder")
    brief = "😀 Build a modern website."
    groq_payload = {
        "choices": [{
            "message": {
                "content": json.dumps({
                    "items": [
                        {
                            "id": "x1",
                            "status": "confirmed",
                            "topic": "deliverable",
                            "quote": "website",
                            "start": 0,
                            "end": 1,
                            "note": "Explicit site",
                            "qkey": "deliverable",
                            "priority": "high",
                            "extra_model_field": "ignored cleanly",
                        },
                        {
                            "id": "x2",
                            "status": "confirmed",
                            "topic": "hallucinated",
                            "quote": "mobile app",
                            "start": 0,
                            "end": 10,
                            "note": "Invented",
                            "qkey": "deliverable",
                            "priority": "High",
                        },
                        {
                            "id": "x3",
                            "status": "missing",
                            "topic": "Budget",
                            "quote": "fake quote on missing",
                            "start": None,
                            "end": None,
                            "note": "What is the budget?",
                            "qkey": "budget",
                            "priority": "High",
                        },
                        {
                            "id": "x4",
                            "status": "missing",
                            "topic": "Deadline",
                            "quote": None,
                            "start": None,
                            "end": None,
                            "note": "When do you need launch?",
                            "qkey": "deadline",
                            "priority": "High",
                        },
                    ]
                })
            }
        }]
    }

    class FakeResponse:
        def raise_for_status(self): pass
        def json(self): return groq_payload

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *args): return False
        async def post(self, *args, **kwargs): return FakeResponse()

    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)
    res = client.post("/analyse", json={"text": brief, "use_ai": True, "ai_consent": True})
    assert res.status_code == 200
    body = res.json()
    assert body["engine"] == "groq"
    assert "2 ungrounded AI items were dropped" in body["notice"]
    assert len(body["items"]) == 2
    confirmed = next(i for i in body["items"] if i["status"] == "confirmed")
    assert utf16_slice(brief, confirmed["start"], confirmed["end"]) == "website"
    assert confirmed["priority"] == "High"
    assert confirmed["source"] == "ai"

def test_groq_failure_falls_back_to_rules_without_leaking_key(monkeypatch):
    secret = "test-secret-should-never-leak"
    monkeypatch.setenv("GROQ_API_KEY", secret)

    class FailingAsyncClient:
        def __init__(self, *args, **kwargs): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *args): return False
        async def post(self, *args, **kwargs):
            raise httpx.ConnectError(f"failed with {secret}")

    monkeypatch.setattr(httpx, "AsyncClient", FailingAsyncClient)
    res = client.post("/analyse", json={"text": "Need a modern website.", "use_ai": True, "ai_consent": True})
    assert res.status_code == 200
    body = res.json()
    assert body["engine"] == "rules-v1"
    assert "rules-only analysis" in body["notice"]
    assert secret not in res.text
    assert any(i["quote"] == "website" for i in body["items"])

def test_ai_requires_explicit_request_and_consent(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "placeholder-for-test-only")
    calls = []
    async def fake_provider(text):
        calls.append(text)
        from app.groq_provider import GroqResult
        items = analyze_text(text)
        return GroqResult(items=items, dropped=0)
    import app.routes as routes
    monkeypatch.setattr(routes, "analyze_with_groq", fake_provider)

    default = client.post("/analyse", json={"text": "Need a website."})
    assert default.status_code == 200
    assert default.json()["engine"] == "rules-v1"
    assert calls == []

    no_consent = client.post("/analyse", json={"text": "Need a website.", "use_ai": True})
    assert no_consent.status_code == 200
    assert no_consent.json()["engine"] == "rules-v1"
    assert calls == []

    consented = client.post("/analyse", json={"text": "Need a website.", "use_ai": True, "ai_consent": True})
    assert consented.status_code == 200
    assert consented.json()["engine"] == "groq"
    assert calls == ["Need a website."]


def test_ai_disabled_in_settings_never_calls_provider(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "placeholder-for-test-only")
    monkeypatch.setenv("AI_ENABLED", "false")
    calls = []
    import app.routes as routes
    async def fake_provider(text):
        calls.append(text)
        raise AssertionError("provider must not be called")
    monkeypatch.setattr(routes, "analyze_with_groq", fake_provider)
    response = client.post("/analyse", json={"text": "Need a website.", "use_ai": True, "ai_consent": True})
    assert response.status_code == 200
    assert response.json()["engine"] == "rules-v1"
    assert calls == []


def test_groq_masks_personal_data_before_provider_and_restores_original_quote(monkeypatch):
    from app.groq_provider import _mask_personal_data
    text = "Contact me at person@example.com or +1 415 555 0100 https://example.com"
    masked = _mask_personal_data(text)
    assert "person@example.com" not in masked
    assert "+1 415 555 0100" not in masked
    assert "https://example.com" not in masked
    assert len(masked) == len(text)

def test_groq_receives_masked_text_and_restores_original_evidence(monkeypatch):
    from app.groq_provider import analyze_with_groq
    monkeypatch.setenv("GROQ_API_KEY", "placeholder-for-test-only")
    brief = "Contact person@example.com about the website."
    masked_email = "█" * len("person@example.com")
    response_payload = {"choices": [{"message": {"content": json.dumps({"items": [{
        "status": "confirmed", "topic": "contact", "quote": masked_email,
        "note": "Contact detail", "qkey": "responsibility", "priority": "Medium"
    }]})}}]}
    sent = {}
    class FakeResponse:
        def raise_for_status(self): pass
        def json(self): return response_payload
    class FakeAsyncClient:
        def __init__(self, *args, **kwargs): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *args): return False
        async def post(self, url, **kwargs):
            sent.update(kwargs["json"])
            return FakeResponse()
    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)
    import asyncio
    result = asyncio.run(analyze_with_groq(brief))
    provider_text = sent["messages"][1]["content"]
    assert "person@example.com" not in provider_text
    assert masked_email in provider_text
    assert result.items[0].quote == "person@example.com"
    assert utf16_slice(brief, result.items[0].start, result.items[0].end) == "person@example.com"

def test_health_reports_model_zdr_and_cautious_notice(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "placeholder-for-test-only")
    monkeypatch.setenv("AI_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    monkeypatch.setenv("AI_ZDR_CONFIRMED", "true")
    response = client.get("/health")
    data = response.json()
    assert data["provider"] == "groq"
    assert data["model"] == "test-model"
    assert data["ai_available"] is True
    assert data["zdr_confirmed"] is True
    assert "configured for zero data retention" in data["ai_notice"]


def test_request_text_is_not_written_to_application_logs(caplog):
    secret_brief = "Private client phrase 98765 unique marker"
    response = client.post("/analyse", json={"text": secret_brief})
    assert response.status_code == 200
    assert secret_brief not in caplog.text
