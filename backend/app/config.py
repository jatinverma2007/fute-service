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


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ROOT / "backend" / ".env"), extra="ignore")

    database_url: str = f"sqlite:///{ROOT / 'backend' / 'data' / 'app.db'}"
    jwt_secret: str = "dev-only-insecure-secret-change-me-in-env"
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


settings = Settings()
