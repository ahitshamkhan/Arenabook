import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

_password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(raw: str) -> str:
    # Fast SHA-256 is fine here because tokens are long and random. Passwords
    # are guessable, so they need the slow Argon2 hash above.
    return hashlib.sha256(raw.encode()).hexdigest()


def new_token() -> tuple[str, str]:
    """Return (raw_token, sha256_hash). Give out the raw one, store only the hash."""
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)
