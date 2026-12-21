"""Organisation isolation and role enforcement are checked on the server."""
from .conftest import login, sample, upload_both_and_compare


def test_beta_reviewer_cannot_access_alpha_project_or_change(client):
    _, alpha_pid, r = upload_both_and_compare(client)
    change_id = r.json()["changes"][0]["id"]
    beta = login(client, "reviewer@beta.test")

    # Beta sees only its own project in listings
    assert [p["name"] for p in client.get("/api/projects", headers=beta).json()] == ["Maple Court"]
    # Direct URL / API access to Alpha resources is denied without confirming they exist
    assert client.get(f"/api/projects/{alpha_pid}", headers=beta).status_code == 404
    assert client.get(f"/api/projects/{alpha_pid}/versions", headers=beta).status_code == 404
    assert client.get(f"/api/changes/{change_id}", headers=beta).status_code == 404
    # Beta's reviewer role does not let it approve Alpha's change
    r = client.post(f"/api/changes/{change_id}/decision", headers=beta, json={"decision": "approved", "comment": "x"})
    assert r.status_code == 404
    alpha_rev = login(client, "reviewer@alpha.test")
    assert client.get(f"/api/changes/{change_id}", headers=alpha_rev).json()["status"] == "pending"


def test_non_reviewers_cannot_approve_and_non_designers_cannot_upload(client):
    _, pid, r = upload_both_and_compare(client)
    change_id = r.json()["changes"][0]["id"]
    for email in ("designer@alpha.test", "marketing@alpha.test"):
        h = login(client, email)
        res = client.post(f"/api/changes/{change_id}/decision", headers=h, json={"decision": "approved", "comment": ""})
        assert res.status_code == 403
    h = login(client, "marketing@alpha.test")
    res = client.post(f"/api/projects/{pid}/versions", headers=h,
                      files={"file": ("v3.txt", sample("alpha_project_a_v1.txt"), "text/plain")})
    assert res.status_code == 403
    assert client.get("/api/projects").status_code == 401  # no token
