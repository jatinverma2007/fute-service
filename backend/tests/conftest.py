import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import ai
from app.db import Base, get_db
from app.main import app
from app.seed import seed

ROOT = Path(__file__).resolve().parents[2]
PASSWORD = "test-password-123"

# What a well-behaved model returns for Cedar Heights v1 -> v2 (used only in tests; the app calls OpenAI).
GOOD_AI_OUTPUT = {"changes": [
    {"field": "Entrance facade", "old_value": "limestone", "new_value": "terracotta",
     "evidence_old": "Entrance facade: limestone", "evidence_new": "Entrance facade: terracotta",
     "affected_departments": ["Design", "Marketing", "Sales"], "suggested_action": "Update renders and brochures.",
     "impact_type": "direct", "confidence": "high", "uncertainty_note": None},
    {"field": "Clubhouse area", "old_value": "1,200 sqm", "new_value": "1,350 sqm",
     "evidence_old": "Clubhouse area: 1,200 sqm", "evidence_new": "Clubhouse area: 1,350 sqm",
     "affected_departments": ["Design", "Marketing", "Sales"], "suggested_action": "Revise amenity collateral.",
     "impact_type": "direct", "confidence": "high", "uncertainty_note": None},
    {"field": "Sales gallery opening", "old_value": "15 March 2027", "new_value": "22 March 2027",
     "evidence_old": "Sales gallery opening: 15 March 2027", "evidence_new": "Sales gallery opening: 22 March 2027",
     "affected_departments": ["Marketing", "Sales"], "suggested_action": "Reschedule launch communications.",
     "impact_type": "direct", "confidence": "high", "uncertainty_note": None},
]}


class StubAI:
    def __init__(self, raw):
        self.raw = raw

    def compare(self, old_text, new_text):
        if isinstance(self.raw, Exception):
            raise self.raw
        return self.raw, 100, 50


@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    TestSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with TestSession() as db:
        seed(db, password=PASSWORD)

    def _get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _get_db
    app.dependency_overrides[ai.get_ai_client] = lambda: StubAI(json.dumps(GOOD_AI_OUTPUT))
    c = TestClient(app)
    yield c
    app.dependency_overrides.clear()


def login(client, email):
    r = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def sample(name):
    return (ROOT / "sample-data" / name).read_bytes()


def alpha_project_id(client, headers):
    return next(p["id"] for p in client.get("/api/projects", headers=headers).json() if p["name"] == "Cedar Heights")


def upload_both_and_compare(client):
    """Designer uploads v1 & v2 and runs a comparison. Returns (designer_headers, project_id, comparison json)."""
    d = login(client, "designer@alpha.test")
    pid = alpha_project_id(client, d)
    v1 = client.post(f"/api/projects/{pid}/versions", headers=d,
                     files={"file": ("v1.txt", sample("alpha_project_a_v1.txt"), "text/plain")}).json()
    v2 = client.post(f"/api/projects/{pid}/versions", headers=d,
                     files={"file": ("v2.txt", sample("alpha_project_a_v2.txt"), "text/plain")}).json()
    r = client.post(f"/api/projects/{pid}/comparisons", headers=d,
                    json={"base_version_id": v1["id"], "target_version_id": v2["id"]})
    return d, pid, r
