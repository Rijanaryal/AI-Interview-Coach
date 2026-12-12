import pytest

from app.core.errors import AIServiceError
from app.services.ai_service import StubAIService, parse_json
from tests.conftest import API, register


def create(client, auth, **kwargs):
    body = {"title": "Backend practice", "role": "Python Developer", "question_count": 3, **kwargs}
    res = client.post(f"{API}/interviews", json=body, headers=auth)
    assert res.status_code == 201, res.text
    return res.json()


def test_create_with_generated_questions(client, auth):
    data = create(client, auth)
    assert data["status"] == "in_progress"
    assert data["question_count"] == 3
    assert [q["order"] for q in data["questions"]] == [1, 2, 3]
    assert "Python Developer" in data["questions"][0]["content"]


def test_create_without_questions_is_pending(client, auth):
    data = create(client, auth, question_count=0)
    assert data["status"] == "pending"
    assert data["questions"] == []


def test_answer_evaluate_and_stale_feedback(client, auth):
    interview = create(client, auth)
    iid, qid = interview["id"], interview["questions"][0]["id"]
    base = f"{API}/interviews/{iid}/questions/{qid}"

    # Evaluating without an answer is a clear 400.
    res = client.post(f"{base}/evaluate", headers=auth)
    assert res.status_code == 400 and res.json()["code"] == "answer_required"

    res = client.put(f"{base}/answer", json={"content": "I built APIs " * 20}, headers=auth)
    assert res.status_code == 200 and res.json()["feedback"] is None

    res = client.post(f"{base}/evaluate", headers=auth)
    assert res.status_code == 200
    fb = res.json()["feedback"]
    assert 0 <= fb["score"] <= 10

    # Re-evaluating replaces feedback instead of 409-ing.
    assert client.post(f"{base}/evaluate", headers=auth).status_code == 200

    # Changing the answer drops stale feedback.
    res = client.put(f"{base}/answer", json={"content": "A different answer"}, headers=auth)
    assert res.json()["feedback"] is None

    detail = client.get(f"{API}/interviews/{iid}", headers=auth).json()
    assert detail["answered_count"] == 1
    assert detail["evaluated_count"] == 0


def test_list_summaries_and_stats(client, auth):
    a = create(client, auth, title="One")
    create(client, auth, title="Two", question_count=0)
    q = a["questions"][0]
    base = f"{API}/interviews/{a['id']}/questions/{q['id']}"
    client.put(f"{base}/answer", json={"content": "word " * 100}, headers=auth)
    client.post(f"{base}/evaluate", headers=auth)

    listing = client.get(f"{API}/interviews", headers=auth).json()
    assert listing["total"] == 2
    one = next(i for i in listing["items"] if i["title"] == "One")
    assert one["question_count"] == 3 and one["evaluated_count"] == 1
    assert one["average_score"] is not None

    assert client.get(f"{API}/interviews?q=two", headers=auth).json()["total"] == 1

    stats = client.get(f"{API}/interviews/stats", headers=auth).json()
    assert stats["total_interviews"] == 2
    assert stats["questions_answered"] == 1
    assert len(stats["recent_scores"]) == 1


def test_complete_and_delete_cascades(client, auth):
    interview = create(client, auth)
    iid = interview["id"]
    q = interview["questions"][0]
    client.put(f"{API}/interviews/{iid}/questions/{q['id']}/answer", json={"content": "hi there"}, headers=auth)

    res = client.patch(f"{API}/interviews/{iid}", json={"status": "completed"}, headers=auth)
    assert res.json()["status"] == "completed" and res.json()["completed_at"]

    assert client.delete(f"{API}/interviews/{iid}", headers=auth).status_code == 204
    assert client.get(f"{API}/interviews/{iid}", headers=auth).status_code == 404


def test_manual_question_and_renumber_on_delete(client, auth):
    interview = create(client, auth)
    iid = interview["id"]
    res = client.post(f"{API}/interviews/{iid}/questions", json={"content": "What is a closure?"}, headers=auth)
    assert res.status_code == 201 and res.json()["order"] == 4

    first = interview["questions"][0]["id"]
    assert client.delete(f"{API}/interviews/{iid}/questions/{first}", headers=auth).status_code == 204
    orders = [q["order"] for q in client.get(f"{API}/interviews/{iid}", headers=auth).json()["questions"]]
    assert orders == [1, 2, 3]


def test_other_users_cannot_access(client, auth):
    interview = create(client, auth)
    other = register(client, email="eve@example.com")
    headers = {"Authorization": f"Bearer {other['access_token']}"}
    assert client.get(f"{API}/interviews/{interview['id']}", headers=headers).status_code == 404
    qid = interview["questions"][0]["id"]
    res = client.put(f"{API}/interviews/{interview['id']}/questions/{qid}/answer",
                     json={"content": "x"}, headers=headers)
    assert res.status_code == 404


def test_validation(client, auth):
    res = client.post(f"{API}/interviews", json={"title": "", "difficulty": "insane"}, headers=auth)
    assert res.status_code == 422
    res = client.post(f"{API}/interviews", json={"title": "x", "unknown": 1}, headers=auth)
    assert res.status_code == 422


def test_ai_failure_returns_safe_503(client, auth, monkeypatch):
    async def boom(self, **kwargs):
        raise RuntimeError("secret provider stack trace")

    monkeypatch.setattr(StubAIService, "_generate_raw", boom)
    interview = create(client, auth, question_count=0)
    res = client.post(f"{API}/interviews/{interview['id']}/questions/generate", json={"count": 2}, headers=auth)
    assert res.status_code == 503
    assert "secret" not in res.text
    assert res.json()["code"] == "ai_unavailable"


def test_parse_json_tolerates_fences():
    assert parse_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert parse_json('Sure! {"a": 2} hope that helps') == {"a": 2}
    with pytest.raises(ValueError):
        parse_json("")


@pytest.mark.anyio
async def test_ai_retries_then_succeeds():
    calls = {"n": 0}

    class Flaky(StubAIService):
        async def _evaluate_raw(self, **kwargs):
            calls["n"] += 1
            if calls["n"] == 1:
                return {"content": "", "score": 99}
            return await super()._evaluate_raw(**kwargs)

    result = await Flaky(max_retries=1).evaluate_answer(question="q", answer="a b c", role=None)
    assert calls["n"] == 2 and 0 <= result.score <= 10

    class Broken(StubAIService):
        async def _evaluate_raw(self, **kwargs):
            raise RuntimeError("down")

    with pytest.raises(AIServiceError):
        await Broken(max_retries=0).evaluate_answer(question="q", answer="a", role=None)
