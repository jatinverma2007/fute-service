"""Startup configuration check: production refuses insecure secrets; messages never echo values."""
from app.config import DEV_JWT_SECRET, Settings


def test_production_refuses_default_or_short_jwt_secret():
    for secret in (DEV_JWT_SECRET, "q7Zx-tiny"):
        # Deliberately fake values: this test checks validation logic, not real credentials.
        errors, _ = Settings(_env_file=None, app_env="production", jwt_secret=secret, groq_api_key="x", seed_demo_password="p").problems()  # gitleaks:allow
        assert errors and "JWT_SECRET" in errors[0]
        assert secret not in errors[0]


def test_development_only_warns_and_reports_missing_keys():
    errors, warnings = Settings(_env_file=None, app_env="development", groq_api_key="", seed_demo_password="").problems()
    assert errors == []
    assert any("GROQ_API_KEY" in w for w in warnings) and any("SEED_DEMO_PASSWORD" in w for w in warnings)


def test_strong_production_config_passes():
    errors, warnings = Settings(_env_file=None, app_env="production", jwt_secret="x" * 48, groq_api_key="gsk_test", seed_demo_password="p").problems()
    assert errors == [] and warnings == []
