"""Operator CLI.

  python -m app.cli seed                       # (re)apply backend/config/organisations.json
  python -m app.cli onboard --slug gamma --name "Gamma Homes" --reviewer-email reviewer@gamma.test
"""
import argparse

from .config import settings
from .db import Base, SessionLocal, engine
from .seed import seed, upsert_org


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("seed")
    ob = sub.add_parser("onboard")
    ob.add_argument("--slug", required=True)
    ob.add_argument("--name", required=True)
    ob.add_argument("--reviewer-email", required=True)
    ob.add_argument("--project", default="First Project")
    args = ap.parse_args()

    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if args.cmd == "seed":
            seed(db)
        else:
            upsert_org(db, {"slug": args.slug, "name": args.name,
                            "branding": {"monogram": args.name[:1].upper(), "accent_hex": "#1F3A2E"},
                            "settings": {"require_comment_on_reject": True, "ai_daily_limit": 20, "max_upload_kb": 2048},
                            "projects": [{"code": "P1", "name": args.project}],
                            "users": [{"email": args.reviewer_email, "full_name": f"{args.name} Reviewer",
                                       "role": "reviewer", "department": "Review"}]},
                       settings.seed_demo_password)
            db.commit()
    print("done")


if __name__ == "__main__":
    main()
