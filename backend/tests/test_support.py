import pytest
from sqlalchemy.orm import Session

from app.core.database import engine
from app.models import SupportMessage
from tests.conftest import API


@pytest.mark.parametrize("kind,email", [("feedback", None), ("report", "test@example.com")])
def test_submit_without_account(client, kind, email):
    data = {"kind": kind, "message": "  Test message  ", "email": email}
    result = client.post(f"{API}/support", json=data)
    assert result.status_code == 201
    assert set(result.json()) == {"reference"}
    with Session(engine) as db:
        row = db.get(SupportMessage, result.json()["reference"])
        assert (row.kind, row.message, row.email) == (kind, "Test message", email)
    assert client.get(f"{API}/support").status_code == 405


def test_support_validation_and_limit(client):
    data = {"kind": "report", "message": "Cannot open a session"}
    for invalid in ({"kind": "other"}, {"message": "     "}, {"message": "x" * 3001}, {"email": "bad"}):
        assert client.post(f"{API}/support", json={**data, **invalid}).status_code == 422
    assert client.post(f"{API}/support", json=data).status_code == 201
    assert client.post(f"{API}/support", json=data).status_code == 429
