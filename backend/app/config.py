"""Runtime configuration. Every secret comes from environment variables (or a git-ignored .env)."""
import os
import tempfile
from pathlib import Path

from typing import Literal, NamedTuple

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]   # `backend/` locally, the service root on Vercel
ROOT = BACKEND_DIR.parent                            # repository root (only meaningful in a full checkout)

# Vercel sets VERCEL=1 in builds and functions. Its filesystem is read-only except for the temp directory.
ON_VERCEL = bool(os.environ.get("VERCEL"))


def _default_database_url() -> str:
    if ON_VERCEL:
        # Ephemeral: each serverless instance gets its own copy, and it is lost on cold start.
        # Set DATABASE_URL to a PostgreSQL database for anything beyond a quick demo.
        return f"sqlite:///{Path(tempfile.gettempdir()) / 'change_desk.db'}"
    return f"sqlite:///{BACKEND_DIR / 'data' / 'app.db'}"


def normalise_database_url(url: str) -> str:
    """Hosting providers hand out postgres:// or postgresql:// URLs; SQLAlchemy needs the psycopg 3 driver name."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


class AIConfig(NamedTuple):
    label: str
    api_key: str
    base_url: str | None
    model: str
    key_env: str


DEV_JWT_SECRET = "dev-only-insecure-secret-change-me-in-env"


class Settings(BaseSettings):
    # env_ignore_empty: a variable that exists but is empty (common when a host imports .env.example) falls back to its default.
    model_config = SettingsConfigDict(env_file=str(BACKEND_DIR / ".env"), extra="ignore", env_ignore_empty=True)

    database_url: str = _default_database_url()
    # Hosted deployments are always treated as production: a weak JWT_SECRET stops the server from starting.
    app_env: Literal["development", "production"] = "production" if ON_VERCEL else "development"
    jwt_secret: str = DEV_JWT_SECRET
    jwt_expiry_minutes: int = 480
    # AI provider: "groq" (default) or "openai". Both use the OpenAI Python SDK (Groq is OpenAI-compatible).
    ai_provider: Literal["groq", "openai"] = "groq"
    ai_timeout_s: float = 30.0
    groq_api_key: str = ""
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_model: str = "openai/gpt-oss-120b"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    seed_demo_password: str = ""
    org_config_path: str = str(BACKEND_DIR / "config" / "organisations.json")
    cors_origins: str = "http://localhost:5173"
    static_dir: str = str(ROOT / "frontend" / "dist")  # served only when present (Docker / local); Vercel serves the frontend itself
    max_compare_chars: int = 20000

    def ai(self) -> AIConfig:
        if self.ai_provider == "openai":
            return AIConfig("OpenAI", self.openai_api_key, None, self.openai_model, "OPENAI_API_KEY")
        return AIConfig("Groq", self.groq_api_key, self.groq_base_url, self.groq_model, "GROQ_API_KEY")


    def problems(self) -> tuple[list[str], list[str]]:
        """Configuration check run at startup: (fatal errors, warnings). Never includes secret values."""
        errors, warnings = [], []
        weak_jwt = self.jwt_secret == DEV_JWT_SECRET or len(self.jwt_secret) < 32
        if weak_jwt:
            (errors if self.app_env == "production" else warnings).append(
                "JWT_SECRET is missing, the development default, or shorter than 32 characters.")
        if ON_VERCEL and self.database_url.startswith("sqlite"):
            warnings.append("DATABASE_URL is not set: using temporary SQLite storage that is lost on restart and not shared between instances.")
        if not self.seed_demo_password:
            warnings.append("SEED_DEMO_PASSWORD is empty: the demonstration accounts will not be created.")
        if not self.ai().api_key:
            warnings.append(f"{self.ai().key_env} is empty: AI comparisons will fail until it is set.")
        return errors, warnings


settings = Settings()
