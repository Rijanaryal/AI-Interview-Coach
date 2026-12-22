# AI Interview Coach

Practice interviews with AI-generated questions and structured, scored feedback.

- **backend/** — FastAPI, SQLAlchemy 2, Alembic, PostgreSQL. AI providers: Gemini, OpenAI, or a local stub.
- **frontend/my-app/** — Next.js 16 (App Router), React 19, Tailwind CSS v4.

## Run locally

### Backend

```bash
cd backend
python -m venv venv && venv\Scripts\activate      # macOS/Linux: source venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env                               # set DATABASE_URL, SECRET_KEY, AI_*
alembic upgrade head
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs · Health: `/health/live`, `/health/ready`

Run the tests (SQLite + stub AI, no external services needed):

```bash
pytest
```

### Frontend

```bash
cd frontend/my-app
npm install
cp .env.example .env.local                          # NEXT_PUBLIC_API_URL
npm run dev
```

Open http://localhost:3000.

## Run with Docker

```bash
cp .env.example .env     # set SECRET_KEY at minimum
docker compose up --build
```

The backend container runs migrations on start (`RUN_MIGRATIONS=false` to skip).

## API overview (`/api/v1`)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create an account (returns user details) |
| POST | `/auth/login` | Log in (returns token + user) |
| POST | `/support` | Submit feedback or a report and receive a reference number |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Request a reset link / set a new password |
| GET/PATCH/DELETE | `/users/me` | Profile; `POST /users/me/password` to change password |
| GET/POST | `/interviews` | List (paginated, `status`, `q` filters) / create (optionally generating questions) |
| GET | `/interviews/stats` | Dashboard stats |
| GET/PATCH/DELETE | `/interviews/{id}` | Full interview with questions, answers and feedback |
| POST | `/interviews/{id}/questions` · `/questions/generate` | Add manually / generate with AI |
| PUT | `/interviews/{id}/questions/{qid}/answer` | Save answer (clears stale feedback) |
| POST | `/interviews/{id}/questions/{qid}/evaluate` | Get or refresh AI feedback |

Errors are always `{"detail": str, "code": str, "request_id": str}`.

## Reviewing feedback and reports

The footer forms accept guest and signed-in submissions. The API stores them in
`support_messages` without attaching an account ID. Staff with database access
can review the latest submissions using this query. Contact emails are optional.

```sql
SELECT created_at, kind, reference, message, email
FROM support_messages
ORDER BY created_at DESC
LIMIT 50;
```

There is no public read endpoint or automatic email notification. Treat submissions
as private. Account deletion does not remove support messages.

## Production notes

- `ENVIRONMENT=production` turns on JSON logs and HSTS, turns off `/docs`, and requires a `SECRET_KEY` of 32+ characters.
- `CORS_ORIGINS` must list your frontend origin(s).
- Rate limits are in-memory, per process. Use Redis-backed limits if you run multiple replicas.
- `NEXT_PUBLIC_API_URL` is baked into the frontend at build time.
