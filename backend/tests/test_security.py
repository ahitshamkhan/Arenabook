from app.core.security import hash_password, hash_token, new_token, verify_password


def test_correct_password_verifies() -> None:
    password_hash = hash_password("Player@123")

    assert password_hash != "Player@123"
    assert verify_password("Player@123", password_hash) is True


def test_wrong_password_fails() -> None:
    assert verify_password("wrong", hash_password("Player@123")) is False


def test_token_hash_is_stable() -> None:
    raw, token_hash = new_token()

    assert hash_token(raw) == token_hash
    assert hash_token(raw) == hash_token(raw)


def test_raw_token_is_not_the_hash() -> None:
    raw, token_hash = new_token()

    assert raw != token_hash
