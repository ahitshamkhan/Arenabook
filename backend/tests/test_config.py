import pytest
from pydantic import ValidationError

from app.core.config import DEV_SECRET_KEY, Settings


def make_settings(app_env: str, secret_key: str) -> Settings:
    return Settings(
        _env_file=None,
        database_url="postgresql+psycopg://user:db-password@localhost/x",
        app_env=app_env,
        secret_key=secret_key,
    )


@pytest.mark.parametrize("secret_key", ["", DEV_SECRET_KEY])
def test_production_needs_its_own_secret_key(secret_key: str) -> None:
    with pytest.raises(ValidationError, match="SECRET_KEY must be set") as error:
        make_settings("production", secret_key)

    # The startup error must not print the other settings.
    assert "db-password" not in str(error.value)


def test_production_starts_with_its_own_secret_key() -> None:
    assert make_settings("production", "a-real-key").secret_key == "a-real-key"


def test_development_accepts_the_default_secret_key() -> None:
    assert make_settings("development", DEV_SECRET_KEY).secret_key == DEV_SECRET_KEY
