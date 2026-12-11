from pathlib import Path
from typing import Self

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/.env, resolved from this file so it works no matter where you run commands from.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

# Public, because it is in the repo. Only ever accepted in development.
DEV_SECRET_KEY = "dev-only-secret-change-me"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        extra="ignore",
        # "SMTP_PORT=" with no value means "use the default", not an error.
        env_ignore_empty=True,
        # Keeps passwords and keys out of the error shown when a setting is wrong.
        hide_input_in_errors=True,
    )

    database_url: str
    # Only the test suite needs this, so the app must start without it.
    test_database_url: str | None = None
    cors_origins: list[str] = ["http://localhost:3000"]
    # Set APP_ENV=production on a real deployment, so cookies need HTTPS.
    app_env: str = "development"
    # Where the website lives. Used for the link in verification emails.
    frontend_url: str = "http://localhost:3000"
    # Signs the emailed verification codes.
    secret_key: str = DEV_SECRET_KEY
    # Without these, no email is sent and codes only appear in the console.
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_from: str | None = None

    @model_validator(mode="after")
    def _require_real_secret_key(self) -> Self:
        if not self.is_development and self.secret_key in ("", DEV_SECRET_KEY):
            raise ValueError("SECRET_KEY must be set when APP_ENV is not development")
        return self

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"

    @property
    def cookie_secure(self) -> bool:
        return not self.is_development


settings = Settings()
