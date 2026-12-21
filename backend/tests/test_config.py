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


def test_empty_environment_variables_fall_back_to_defaults(monkeypatch):
    """Hosts such as Vercel can import .env.example with every value empty; that must not crash startup."""
    for name in ("AI_PROVIDER", "AI_TIMEOUT_S", "GROQ_MODEL", "OPENAI_MODEL", "JWT_SECRET"):
        monkeypatch.setenv(name, "")
    cfg = Settings(_env_file=None)
    assert cfg.ai_provider == "groq" and cfg.ai_timeout_s == 30.0 and cfg.groq_model == "openai/gpt-oss-120b"
    assert cfg.jwt_secret  # fell back to the development default, which production mode then rejects


def test_database_url_normalisation_for_hosted_postgres():
    from app.config import normalise_database_url
    assert normalise_database_url("postgres://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert normalise_database_url("postgresql://u:p@h/db?sslmode=require") == "postgresql+psycopg://u:p@h/db?sslmode=require"
    assert normalise_database_url("postgresql+psycopg://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert normalise_database_url("sqlite:///x.db") == "sqlite:///x.db"


def test_org_config_ships_inside_the_backend_folder():
    """Vercel packages only the service root (backend/), so the seed file must live there."""
    from pathlib import Path
    assert (Path(Settings(_env_file=None).org_config_path)).is_file()
    assert Path(Settings(_env_file=None).org_config_path).parent.parent.name == "backend"
