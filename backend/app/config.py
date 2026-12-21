"""Runtime configuration. Every secret comes from environment variables (or a git-ignored .env)."""
from pathlib import Path

from typing import Literal, NamedTuple

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]


class AIConfig(NamedTuple):
    label: str
    api_key: str
    base_url: str | None
    model: str
    key_env: str


DEV_JWT_SECRET = "dev-only-insecure-secret-change-me-in-env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ROOT / "backend" / ".env"), extra="ignore")

    database_url: str = f"sqlite:///{ROOT / 'backend' / 'data' / 'app.db'}"
    app_env: Literal["development", "production"] = "development"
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
    org_config_path: str = str(ROOT / "config" / "organisations.json")
    cors_origins: str = "http://localhost:5173"
    static_dir: str = str(ROOT / "frontend" / "dist")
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
        if not self.seed_demo_password:
            warnings.append("SEED_DEMO_PASSWORD is empty: the demonstration accounts will not be created.")
        if not self.ai().api_key:
            warnings.append(f"{self.ai().key_env} is empty: AI comparisons will fail until it is set.")
        return errors, warnings


settings = Settings()
