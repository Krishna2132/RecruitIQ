"""Application configuration loaded from environment variables."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings with safe defaults."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RecruitIQ"
    app_env: str = "development"
    app_debug: bool = False
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    frontend_origin: str = "http://localhost:5173"
    database_url: str = "sqlite:///./recruitiq.db"

    discovery_provider: str = "demo"
    linkedin_client_id: str = ""
    linkedin_client_secret: str = ""
    linkedin_redirect_uri: str = ""

    gmail_email: str = ""
    gmail_app_password: str = ""

    gemini_api_key: str = ""
    gemini_model: str = ""

    email_delivery_mode: str = "preview"
    email_test_recipient: str = ""
    enable_live_email: bool = False
    log_level: str = "INFO"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
