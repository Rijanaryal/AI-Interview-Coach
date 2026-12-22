import os
import tempfile
from pathlib import Path

# Configure the app for tests *before* it is imported.
_db_file = Path(tempfile.gettempdir()) / f"interview_coach_test_{os.getpid()}.db"
os.environ.update(
    DATABASE_URL=f"sqlite:///{_db_file.as_posix()}",
    SECRET_KEY="test-secret-key-that-is-long-enough-123456",
    ENVIRONMENT="test",
    AI_PROVIDER="stub",
    AI_MAX_RETRIES="0",
    RATE_LIMIT_AUTH_PER_MINUTE="1000",
    RATE_LIMIT_AI_PER_MINUTE="1000",
    LOG_LEVEL="WARNING",
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, engine  # noqa: E402
from app.core.rate_limit import limiter  # noqa: E402
from app.main import app  # noqa: E402

API = "/api/v1"


@pytest.fixture(autouse=True)
def _fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    limiter.reset()
    yield


@pytest.fixture(scope="session", autouse=True)
def _cleanup():
    yield
    engine.dispose()
    _db_file.unlink(missing_ok=True)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def register(client, email="ada@example.com", password="secret123", name="Ada"):
    res = client.post(f"{API}/auth/register", json={"name": name, "email": email, "password": password})
    assert res.status_code == 201, res.text
    return res.json()


def register_and_login(client, email="ada@example.com", password="secret123"):
    register(client, email=email, password=password)
    res = client.post(f"{API}/auth/login", data={"username": email, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture
def auth(client):
    return register_and_login(client)
