"""AI output parsing, hallucination guard, failure/retry, and the approval workflow."""
import json

import openai

from app import ai
from app.main import app

from .conftest import GOOD_AI_OUTPUT, StubAI, login, upload_both_and_compare


def test_ai_parsing_valid_output_is_verified_against_documents(client):
    _, _, r = upload_both_and_compare(client)
    body = r.json()
    assert r.status_code == 200 and body["status"] == "completed"
    fields = {c["field_name"] for c in body["changes"]}
    assert fields == {"Entrance facade", "Clubhouse area", "Sales gallery opening"}
    assert all(c["evidence_verified"] and not c["is_uncertain"] and c["status"] == "pending" for c in body["changes"])


def test_ai_invented_change_is_flagged_uncertain():
    invented = dict(GOOD_AI_OUTPUT["changes"][0], field="Pool depth", old_value="1.2 m", new_value="1.5 m",
                    evidence_old="Pool depth: 1.2 m", evidence_new="Pool depth: 1.5 m")
    parsed = ai.parse_ai_output(json.dumps({"changes": [invented]}))
    rows = ai.verify_changes(parsed.changes, "Entrance facade: limestone.", "Entrance facade: terracotta.")
    assert rows[0]["evidence_verified"] is False and rows[0]["is_uncertain"] is True
    assert "not found verbatim" in rows[0]["uncertainty_reason"]


def test_ai_invalid_json_and_timeout_fail_safely_then_retry_succeeds(client):
    app.dependency_overrides[ai.get_ai_client] = lambda: StubAI("this is not json")
    d, pid, r = upload_both_and_compare(client)
    assert r.status_code == 200 and r.json()["status"] == "failed" and r.json()["error_code"] == "AI_INVALID_OUTPUT"
    cid = r.json()["id"]

    app.dependency_overrides[ai.get_ai_client] = lambda: StubAI(ai.AIFailure("AI_TIMEOUT", "timed out"))
    r = client.post(f"/api/comparisons/{cid}/retry", headers=d)
    assert r.json()["status"] == "failed" and r.json()["error_code"] == "AI_TIMEOUT"

    app.dependency_overrides[ai.get_ai_client] = lambda: StubAI(json.dumps(GOOD_AI_OUTPUT))
    r = client.post(f"/api/comparisons/{cid}/retry", headers=d)
    assert r.json()["status"] == "completed" and len(r.json()["changes"]) == 3
    assert r.json()["attempt_count"] == 3


def test_approval_flow_notifies_marketing_and_feeds_only_approved(client):
    _, _, r = upload_both_and_compare(client)
    facade, clubhouse = r.json()["changes"][0], r.json()["changes"][1]
    rev = login(client, "reviewer@alpha.test")
    mkt = login(client, "marketing@alpha.test")

    # marketing cannot see pending items, even if it asks
    assert client.get("/api/changes?status=pending", headers=mkt).json() == []

    ok = client.post(f"/api/changes/{facade['id']}/decision", headers=rev, json={"decision": "approved", "comment": "Agreed."})
    assert ok.status_code == 200 and ok.json()["status"] == "approved" and len(ok.json()["decisions"]) == 1
    again = client.post(f"/api/changes/{facade['id']}/decision", headers=rev, json={"decision": "rejected", "comment": "no"})
    assert again.status_code == 409

    no_comment = client.post(f"/api/changes/{clubhouse['id']}/decision", headers=rev, json={"decision": "rejected"})
    assert no_comment.status_code == 422  # Alpha requires a comment on rejection
    client.post(f"/api/changes/{clubhouse['id']}/decision", headers=rev, json={"decision": "rejected", "comment": "Hold."})

    notes = client.get("/api/notifications", headers=mkt).json()
    assert notes["unread"] == 1 and "Entrance facade" in notes["items"][0]["title"]
    feed = client.get("/api/feed/approved", headers=mkt).json()
    assert [c["field_name"] for c in feed] == ["Entrance facade"]


def test_invalid_uploads_are_rejected_cleanly(client):
    d = login(client, "designer@alpha.test")
    pid = client.get("/api/projects", headers=d).json()[0]["id"]
    cases = [("img.png", b"\x89PNG....", 422), ("empty.txt", b"", 422), ("fake.pdf", b"not a pdf", 422)]
    for name, data, code in cases:
        r = client.post(f"/api/projects/{pid}/versions", headers=d, files={"file": (name, data, "application/octet-stream")})
        assert r.status_code == code, (name, r.text)
        assert "detail" in r.json()


def test_marketing_dashboard_never_shows_rejections(client):
    _, _, r = upload_both_and_compare(client)
    approved, rejected = r.json()["changes"][0], r.json()["changes"][1]
    rev = login(client, "reviewer@alpha.test")
    client.post(f"/api/changes/{approved['id']}/decision", headers=rev, json={"decision": "approved", "comment": "ok"})
    client.post(f"/api/changes/{rejected['id']}/decision", headers=rev, json={"decision": "rejected", "comment": "secret reason"})
    mkt = login(client, "marketing@alpha.test")
    texts = " ".join(a["text"] + " " + (a["comment"] or "") for a in client.get("/api/dashboard", headers=mkt).json()["activity"])
    assert "rejected" not in texts and "secret reason" not in texts and "approved" in texts
    rev_texts = " ".join(a["text"] for a in client.get("/api/dashboard", headers=rev).json()["activity"])
    assert "rejected" in rev_texts  # reviewers still see the full history
