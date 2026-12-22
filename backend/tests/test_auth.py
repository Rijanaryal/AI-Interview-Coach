from tests.conftest import API, register


def test_register_creates_user_without_logging_in(client):
    data = register(client, email="Ada@Example.com")
    assert data["email"] == "ada@example.com"
    assert "access_token" not in data
    assert client.get(f"{API}/users/me").status_code == 401


def test_duplicate_email_is_rejected_case_insensitively(client):
    register(client)
    res = client.post(f"{API}/auth/register", json={"name": "B", "email": "ADA@example.com", "password": "secret123"})
    assert res.status_code == 409
    assert res.json()["code"] == "email_taken"


def test_weak_password_rejected(client):
    res = client.post(f"{API}/auth/register", json={"name": "A", "email": "a@b.co", "password": "short"})
    assert res.status_code == 422
    body = res.json()
    assert body["code"] == "validation_error"
    assert "password" in body["detail"].lower()


def test_login_success_and_failure(client):
    register(client)
    ok = client.post(f"{API}/auth/login", data={"username": "ADA@example.com", "password": "secret123"})
    assert ok.status_code == 200
    assert ok.json()["token_type"] == "bearer"
    assert ok.json()["expires_in"] > 0
    assert ok.json()["access_token"]
    bad = client.post(f"{API}/auth/login", data={"username": "ada@example.com", "password": "wrong123"})
    assert bad.status_code == 401
    assert bad.json()["code"] == "invalid_credentials"
    unknown = client.post(f"{API}/auth/login", data={"username": "nobody@example.com", "password": "x"})
    assert unknown.status_code == 401


def test_me_requires_valid_token(client, auth):
    assert client.get(f"{API}/users/me").status_code == 401
    assert client.get(f"{API}/users/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    res = client.get(f"{API}/users/me", headers=auth)
    assert res.status_code == 200
    assert res.json()["name"] == "Ada"


def test_user_listing_is_not_exposed(client, auth):
    assert client.get(f"{API}/users", headers=auth).status_code in (404, 405)


def test_change_password(client, auth):
    res = client.post(f"{API}/users/me/password", headers=auth,
                      json={"current_password": "secret123", "new_password": "newpass456"})
    assert res.status_code == 204
    assert client.get(f"{API}/users/me", headers=auth).status_code == 401
    ok = client.post(f"{API}/auth/login", data={"username": "ada@example.com", "password": "newpass456"})
    assert ok.status_code == 200
    fresh = {"Authorization": f"Bearer {ok.json()['access_token']}"}
    assert client.get(f"{API}/users/me", headers=fresh).status_code == 200


def test_forgot_password_does_not_reveal_unknown_email(client):
    res = client.post(f"{API}/auth/forgot-password", json={"email": "nobody@example.com"})
    assert res.status_code == 200
    body = res.json()
    assert body["reset_token"] is None
    assert "if an account exists" in body["message"].lower()


def test_forgot_password_resets_and_rejects_reuse(client):
    register(client)
    login = client.post(f"{API}/auth/login", data={"username": "ada@example.com", "password": "secret123"})
    old_auth = {"Authorization": f"Bearer {login.json()['access_token']}"}

    requested = client.post(f"{API}/auth/forgot-password", json={"email": "ADA@example.com"})
    assert requested.status_code == 200
    token = requested.json()["reset_token"]
    assert token

    weak = client.post(f"{API}/auth/reset-password", json={"token": token, "new_password": "short"})
    assert weak.status_code == 422

    reset = client.post(f"{API}/auth/reset-password", json={"token": token, "new_password": "resetpass9"})
    assert reset.status_code == 200

    reused = client.post(f"{API}/auth/reset-password", json={"token": token, "new_password": "anotherpass9"})
    assert reused.status_code == 400
    assert reused.json()["code"] == "invalid_reset_token"

    assert client.post(f"{API}/auth/login", data={"username": "ada@example.com", "password": "secret123"}).status_code == 401
    assert client.post(f"{API}/auth/login", data={"username": "ada@example.com", "password": "resetpass9"}).status_code == 200
    assert client.get(f"{API}/users/me", headers=old_auth).status_code == 401


def test_new_reset_request_invalidates_previous_token(client):
    register(client)
    first = client.post(f"{API}/auth/forgot-password", json={"email": "ada@example.com"}).json()["reset_token"]
    second = client.post(f"{API}/auth/forgot-password", json={"email": "ada@example.com"}).json()["reset_token"]
    assert first and second and first != second

    stale = client.post(f"{API}/auth/reset-password", json={"token": first, "new_password": "resetpass9"})
    assert stale.status_code == 400
    fresh = client.post(f"{API}/auth/reset-password", json={"token": second, "new_password": "resetpass9"})
    assert fresh.status_code == 200


def test_expired_reset_token_is_rejected(client):
    from datetime import datetime, timedelta, timezone

    from sqlalchemy import select

    from app.core.database import SessionLocal
    from app.core.security import hash_reset_token
    from app.models import PasswordResetToken

    register(client)
    token = client.post(f"{API}/auth/forgot-password", json={"email": "ada@example.com"}).json()["reset_token"]
    db = SessionLocal()
    try:
        record = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_reset_token(token)))
        assert record is not None
        record.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()
    finally:
        db.close()

    res = client.post(f"{API}/auth/reset-password", json={"token": token, "new_password": "resetpass9"})
    assert res.status_code == 400
    assert res.json()["code"] == "invalid_reset_token"


def test_invalid_reset_token_is_rejected(client):
    res = client.post(
        f"{API}/auth/reset-password",
        json={"token": "not-a-valid-reset-token-value", "new_password": "resetpass9"},
    )
    assert res.status_code == 400
    assert res.json()["code"] == "invalid_reset_token"


def test_production_forgot_password_hides_reset_token(client, monkeypatch):
    from app.core.config import settings

    register(client)
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    res = client.post(f"{API}/auth/forgot-password", json={"email": "ada@example.com"})
    assert res.status_code == 200
    assert res.json()["reset_token"] is None


def test_auth_rate_limit(client, monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "RATE_LIMIT_AUTH_PER_MINUTE", 2)
    for _ in range(2):
        client.post(f"{API}/auth/login", data={"username": "x@y.co", "password": "x"})
    res = client.post(f"{API}/auth/login", data={"username": "x@y.co", "password": "x"})
    assert res.status_code == 429
    assert "Retry-After" in res.headers


def test_responses_have_request_id_and_security_headers(client):
    res = client.get("/health/live", headers={"X-Request-ID": "abc-123"})
    assert res.headers["X-Request-ID"] == "abc-123"
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert client.get("/health/ready").json()["database"] is True
