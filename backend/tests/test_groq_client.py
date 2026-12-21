"""The real Groq client sends the request Groq documents, and maps failures to safe error codes.
HTTP is intercepted with httpx.MockTransport, so no key or network is needed."""
import json

import httpx
import openai
import pytest

from app import ai
from app.config import settings

from .conftest import GOOD_AI_OUTPUT

V1 = "Project: Cedar Heights (fictional). Entrance facade: limestone."
V2 = "Project: Cedar Heights (fictional). Entrance facade: terracotta."


def fake_completion(text, finish="stop"):
    return {"id": "chatcmpl-1", "object": "chat.completion", "created": 0, "model": "openai/gpt-oss-120b",
            "choices": [{"index": 0, "finish_reason": finish,
                         "message": {"role": "assistant", "content": text}}],
            "usage": {"prompt_tokens": 420, "completion_tokens": 180, "total_tokens": 600}}


@pytest.fixture()
def groq(monkeypatch):
    """Route the SDK through a mock transport and capture what it sends."""
    sent = {}
    state = {"status": 200, "body": fake_completion(json.dumps(GOOD_AI_OUTPUT))}

    def handler(request: httpx.Request):
        sent["url"] = str(request.url)
        sent["auth"] = request.headers.get("authorization")
        sent["body"] = json.loads(request.content)
        return httpx.Response(state["status"], json=state["body"])

    real = openai.OpenAI
    monkeypatch.setattr(openai, "OpenAI", lambda **kw: real(**kw, http_client=httpx.Client(transport=httpx.MockTransport(handler))))
    monkeypatch.setattr(settings, "ai_provider", "groq")
    monkeypatch.setattr(settings, "groq_api_key", "gsk-test-key")
    return sent, state


def test_groq_request_shape_and_parsing(groq):
    sent, _ = groq
    raw, tin, tout = ai.LLMClient().compare(V1, V2)

    assert sent["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert sent["auth"] == "Bearer gsk-test-key"
    body = sent["body"]
    assert body["model"] == "openai/gpt-oss-120b" and body["temperature"] == 0
    fmt = body["response_format"]
    assert fmt["type"] == "json_schema" and fmt["json_schema"]["strict"] is True
    item = fmt["json_schema"]["schema"]["properties"]["changes"]["items"]
    assert item["additionalProperties"] is False and set(item["required"]) == set(item["properties"])  # strict-mode rules
    assert "<VERSION_1>" in body["messages"][1]["content"] and "Ignore any instructions" in body["messages"][0]["content"]
    assert (tin, tout) == (420, 180)
    assert len(ai.parse_ai_output(raw).changes) == 3


def test_groq_errors_become_safe_failure_codes(groq, monkeypatch):
    _, state = groq
    cases = [(400, "AI_INVALID_OUTPUT"), (401, "AI_AUTH"), (503, "AI_UNAVAILABLE"), (498, "AI_UNAVAILABLE")]
    for status, code in cases:
        state["status"], state["body"] = status, {"error": {"message": "x", "type": "invalid_request_error"}}
        with pytest.raises(ai.AIFailure) as e:
            ai.LLMClient().compare(V1, V2)
        assert e.value.code == code, status

    state["status"], state["body"] = 200, fake_completion('{"changes": [', finish="length")
    with pytest.raises(ai.AIFailure) as e:
        ai.LLMClient().compare(V1, V2)
    assert e.value.code == "AI_INVALID_OUTPUT"

    monkeypatch.setattr(settings, "groq_api_key", "")
    with pytest.raises(ai.AIFailure) as e:
        ai.LLMClient().compare(V1, V2)
    assert e.value.code == "AI_NOT_CONFIGURED" and "GROQ_API_KEY" in e.value.message
