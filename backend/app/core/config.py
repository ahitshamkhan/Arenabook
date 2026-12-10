from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/.env, resolved from this file so it works no matter where you run commands from.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    database_url: str
    # Only the test suite needs this, so the app must start without it.
    test_database_url: str | None = None
    cors_origins: list[str] = ["http://localhost:3000"]
    # Set APP_ENV=production on a real deployment, so cookies need HTTPS.
    app_env: str = "development"

    @property
    def cookie_secure(self) -> bool:
        return self.app_env != "development"


settings = Settings()
