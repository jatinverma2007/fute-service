# Project Change Desk

A multi-tenant web application for a fictional real-estate developer. Design uploads a revised project
brief, an LLM served by Groq identifies the changes with evidence, an authorised reviewer approves or rejects each one,
and affected departments (Marketing, Sales…) receive in-app alerts. Two organisations, **Alpha** and
**Beta**, run on one codebase. All data is synthetic, taken from the assessment brief.

## Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + Vite + React Router + Tailwind CSS v4 (no UI kit) |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic v2 |
| Database | SQLite for local/demo. PostgreSQL by changing `DATABASE_URL` (see *Migration*) |
| AI | **Groq** (`openai/gpt-oss-120b`) through Groq's OpenAI-compatible Chat Completions API with strict JSON-schema output (constrained decoding). Set `AI_PROVIDER=openai` to use OpenAI instead, with no code changes |
| Auth | JWT (HS256, 8 h) + bcrypt password hashes |
| Deploy | One Docker image: FastAPI serves `/api/*` **and** the built React app (same origin, no CORS) |

## Architecture

```mermaid
flowchart LR
  UI[React SPA] -- "Bearer JWT · same origin" --> API[FastAPI /api]
  API --> SEC[security.py<br/>get_current_user · require_role · get_scoped]
  SEC --> SVC[documents.py · ai.py · workflow.py]
  SVC --> DB[(SQLite / PostgreSQL)]
  SVC -- "server-side key · 30 s timeout" --> OAI[Groq API<br/>or OpenAI]
  CFG[backend/config/organisations.json] -- idempotent seed / onboard CLI --> DB
```

**Workflow:** upload v1 → upload v2 (insert-only versions) → AI comparison → each change saved as
`pending` → reviewer approves or rejects with a comment (append-only history) → on approval, notifications
go to users in each affected department → the approved feed and "current values" show only approved changes.

```
pending ──approve──▶ approved      (terminal)
   └────reject────▶ rejected      (terminal; a second decision returns 409)
comparison: running ─▶ completed | failed ─(retry)─▶ running
```

## Project layout

```
backend/app/
  main.py        app factory, error handlers, health, SPA static serving
  config.py      all settings from env / backend/.env
  models.py      8 tables, every tenant table carries org_id
  security.py    JWT, bcrypt, get_current_user, require_role, get_scoped (tenant guard)
  documents.py   upload validation, PDF/TXT text extraction, insert-only versioning
  ai.py          Groq/OpenAI call, schema validation, evidence verification, failure codes, retry
  workflow.py    atomic approve/reject, decision history, department alerts
  routes.py      every HTTP endpoint
  seed.py, cli.py  organisation onboarding from config
backend/tests/   pytest suite (access control, AI parsing, workflow, uploads)
backend/schema.sql  generated DDL for review
backend/config/organisations.json  tenants, branding, approval settings, seeded users
sample-data/     the three exact synthetic briefs from the assessment
frontend/src/    React app (pages/, ui.jsx design system, api.js, auth.jsx)
```

## Frontend design and engineering

**Direction:** "Old Money" editorial, chosen for a real-estate developer audience. Warm ivory paper, forest green for
authority, burgundy for refusal, and antique gold used only as a rule or focus ring. Serif display type
(Cormorant Garamond) for titles, a humanist sans (Source Sans 3) for interface text, and IBM Plex Mono for references
and versions. Fonts are self-hosted, so the browser makes no third-party requests.

**Sign-in hero:** a Three.js massing model of Cedar Heights (`frontend/src/three/BuildingScene.js`) that acts out the
product. A GSAP timeline cycles it between brief version 1 (limestone podium, 1,200 sqm clubhouse) and version 2
(terracotta, 1,350 sqm), and the caption tracks the change in text for screen readers. It loads only after the page is idle,
compiles shaders asynchronously, pauses when off-screen, and is disposed on unmount. It is drawn only on screens at least
1024 px wide; phones, tablets, "no WebGL" (test with `?webgl=0`) and the preferences toggle get a matching still SVG drawing.

**Motion (purposeful only):** headline lines rise out of masks on sign-in (CSS), comparison results arrive in sequence,
and a decided change slides out of the review queue (GSAP). All of it respects `prefers-reduced-motion` and the in-app
motion preference.

**Responsive:** tested at 320, 375, 390, 768, 1024, 1280, 1440 and 1920 px with no page overflow. Change lists recompose
into stacked cards below 640 px (and the review queue below 1280 px, so Approve/Reject are always reachable).

**Accessibility:** skip links, visible gold focus rings, dialogs that trap and restore focus, toasts announced in a live
region, correct heading order and list semantics, and every text colour at 4.5:1 or better.

**Legal and trust routes** (public, readable without signing in): `/terms`, `/privacy`, `/cookies`,
`/cookie-preferences` (working motion and 3D controls; the app sets no cookies), `/copyright` (licences read from the
installed packages), `/contact`, `/accessibility`, a custom 404 and an application error page. The policies describe the
app's real behaviour and are marked as needing owner and legal review: no legal entity, address or jurisdiction was supplied.

**Measured with Lighthouse 13** (local server, built bundle, simulated throttling):

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Sign-in, desktop | 100 | 100 | 100 | 63* |
| Sign-in, mobile | 98 | 100 | 100 | 63* |
| Terms, mobile | 98 | 100 | 100 | 63* |
| 8 signed-in pages (desktop, via a sign-in user flow) | not measured | 100 | 100 | n/a |

\*SEO is capped on purpose: every route sends `noindex` and `robots.txt` disallows crawling, because this is a private
application. Sign-in on mobile: FCP 0.8 s, LCP 2.3 s, CLS 0, TBT 0 ms. The server gzips responses and marks hashed
assets as immutable for a year.

## Run locally

**Quickest:** from the project folder run `./start.sh`, then open http://localhost:8000. It creates the Python
environment and builds the frontend if needed, checks `backend/.env`, and starts the server. Run tests with `./test.sh`. To start the demo from a clean slate, stop the server and run `./start.sh --reset`.

Manual steps:

Requirements: Python 3.12+, Node 20+.

```bash
# backend
cd backend
python3.12 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt   # runtime + test tools
cp .env.example .env        # then fill in JWT_SECRET, SEED_DEMO_PASSWORD, GROQ_API_KEY
# frontend (built once; FastAPI serves it)
cd ../frontend && npm install && npm run build
# start
cd ../backend && .venv/bin/uvicorn app.main:app --port 8000
# open http://localhost:8000
```

For frontend hot-reload during development, run `npm run dev` in `frontend/` (port 5173, proxies `/api` to 8000).

### Environment variables (names only, never commit values)

| Name | Purpose |
|---|---|
| `APP_ENV` | `development` (default) or `production`. In production the server refuses to start without a strong `JWT_SECRET` |
| `AI_PROVIDER` | `groq` (default) or `openai` |
| `GROQ_API_KEY` | Restricted Groq key (console.groq.com/keys). Read only by the server, never sent to the browser |
| `GROQ_BASE_URL` | Default `https://api.groq.com/openai/v1` (from Groq's OpenAI-compatibility docs) |
| `GROQ_MODEL` | Default `openai/gpt-oss-120b`; `openai/gpt-oss-20b` is cheaper. Both support strict structured outputs |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Only used when `AI_PROVIDER=openai` |
| `AI_TIMEOUT_S` | AI request timeout (default 30) |
| `JWT_SECRET` | 32+ random characters. Generate: `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `SEED_DEMO_PASSWORD` | Password assigned to the four seeded accounts |
| `DATABASE_URL` | Default SQLite file `backend/data/app.db` |
| `CORS_ORIGINS` | Only needed for the Vite dev server |

### Test accounts

| Account | Email | Role |
|---|---|---|
| Alpha Designer | `designer@alpha.test` | designer (uploads, runs comparisons) |
| Alpha Reviewer | `reviewer@alpha.test` | reviewer (approves/rejects, edits org settings) |
| Alpha Marketing | `marketing@alpha.test` | marketing (approved changes and alerts only) |
| Beta Reviewer | `reviewer@beta.test` | reviewer for Beta only |

The password is `SEED_DEMO_PASSWORD` and is shared separately, never stored in the repository.

## Tests

```bash
cd backend && .venv/bin/python -m pytest -q      # 13 passed
```

- `test_access_control.py`: Beta cannot list, open or approve Alpha resources (404, change stays pending). Designer and Marketing cannot approve (403). Marketing cannot upload (403). No token returns 401.
- `test_ai_and_workflow.py`: valid AI output is parsed and verified. An invented change ("Pool depth") is flagged `Unverified`. Invalid JSON and timeout produce `failed`, then retry succeeds. Approval notifies Marketing, a double approval returns 409, a rejection needs a comment and is excluded from the feed. Invalid uploads are rejected cleanly.

- `test_groq_client.py`: intercepts HTTP to prove the exact request sent to Groq (URL `https://api.groq.com/openai/v1/chat/completions`, Bearer `GROQ_API_KEY`, model, strict `json_schema` meeting Groq's strict-mode rules, prompt-injection guard), that token usage is read, and that HTTP 400/401/498/503, a truncated answer and a missing key become `AI_INVALID_OUTPUT`/`AI_AUTH`/`AI_UNAVAILABLE`/`AI_NOT_CONFIGURED`.

- `test_config.py`: production refuses a missing, default or short `JWT_SECRET`; development only warns; messages never contain secret values.

Workflow tests replace only the AI client (dependency injection). The running application always calls the real API.

GitHub Actions (`.github/workflows/ci.yml`) runs the backend tests and the frontend production build on every push and pull request, with a read-only token, no secrets, and actions pinned to commit SHAs.

## Security model

- **Tenant isolation:** every tenant-owned row stores `org_id`. Routes load rows only through
  `get_scoped(model, id, user)`, which runs `WHERE id = :id AND org_id = :caller_org`, or through list queries
  filtered by `org_id`. Cross-organisation access returns **404**, so another tenant's resource is never confirmed to exist.
- **Identity** (organisation and role) is loaded from the database on every request, never trusted from the token payload or request body.
- **Roles** are enforced by `require_role(...)` dependencies (403). The UI hides actions only for convenience.
- **Approval cannot be bypassed:** the only path is `POST /api/changes/{id}/decision` (reviewer role + same org), using
  a conditional `UPDATE … WHERE status='pending'`. Concurrent or repeated decisions get 409, and every decision is an append-only audit row.
- **Secrets** live only in server environment variables (`backend/.env` locally, the host's secret store in production). `.env` files are git-ignored and excluded from the Docker build context; the frontend reads no environment variables, so no key can reach the bundle.
- **Startup check:** the server logs missing configuration and refuses to start with `APP_ENV=production` and a weak `JWT_SECRET`.
- **Caching:** API responses are sent with `Cache-Control: no-store`; only content-hashed static assets are cached.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## AI design and invented changes

- Strict JSON schema output (field, old/new value, verbatim evidence from both versions, departments from an
  allow-list, suggested action, `direct`/`inferred`, confidence, uncertainty note), then re-validated with Pydantic.
- **Server-side grounding:** each evidence quote must appear verbatim in the stored version text, and each value must appear in its quote.
  Failures are kept but marked **◆ Unverified**, with the reason. Inferred or lower-confidence items are marked **◆ Inferred / Uncertain**.
- The prompt treats documents as data (instructions inside uploads are ignored). Temperature is 0.
- Nothing the AI produces is applied automatically: every change starts as `pending`.
- **Failure handling:** timeouts, rate limits, auth errors, unavailability and bad JSON each get an `error_code`. The comparison is
  stored as `failed`, existing pending changes are untouched, and **Retry** re-runs it (`attempt_count` is tracked).
- Identical versions skip the API call entirely.

## API cost estimate

One comparison of the sample briefs uses about 700–1,500 input and 300–1,500 output tokens (gpt-oss reasons before answering). At Groq's listed
`openai/gpt-oss-120b` prices ($0.33 per 1M input, $0.71 per 1M output; `gpt-oss-20b` is $0.17 / $0.36), that is about **$0.001 per comparison**
(check current pricing at console.groq.com/docs/models). Groq does not charge for requests that fail with server errors. Controls: per-organisation daily limit (`ai_daily_limit`, enforced server-side, returns 429), 20,000-character input cap,
`max_completion_tokens=4000`, idempotent re-runs (a completed pair is never re-billed), and token and latency logging per comparison.

## Multi-tenancy and onboarding

Organisations are **data**. `backend/config/organisations.json` defines name, branding (monogram, accent colour, tagline),
approval settings (`require_comment_on_reject`, `ai_daily_limit`, `max_upload_kb`), projects and users. Startup applies it
idempotently. To onboard another client without touching code:

```bash
cd backend && .venv/bin/python -m app.cli onboard --slug gamma --name "Gamma Homes" --reviewer-email reviewer@gamma.test
```

Reviewers can also edit branding and approval rules in **Settings** (`PATCH /api/org/settings`).

**Scaling to 100 organisations:** same code and database, with an `org_id` index on every hot query. Next steps would be
PostgreSQL row-level security as a second safety net, background workers for AI jobs, and per-org rate limits.

## Database and migration

Schema: `backend/schema.sql` (generated from `app/models.py`). Tables: `organisations`, `users`, `projects`,
`document_versions` (insert-only, unique `(project_id, version_number)`, stores original bytes, extracted text,
uploader, timestamp, sha256), `ai_comparisons`, `detected_changes`, `approval_decisions` (append-only),
`notifications` (per-user read/unread).

SQLite is used for the demo. Tables are created on startup with `metadata.create_all`. **Migration to PostgreSQL:**
`pip install "psycopg[binary]"`, set `DATABASE_URL=postgresql+psycopg://…`, and start the app. The models use portable types
(JSON maps to JSONB-compatible JSON, and datetimes are normalised to UTC by a custom type). For ongoing schema changes in production,
add Alembic and generate the first revision from these models (not done here, to keep the build small).

## Deployment

`Dockerfile` builds the React app, then a Python image serves API and SPA together. `render.yaml` defines a Render
web service (Docker, health check `/api/health`). In Render, set `GROQ_API_KEY` and `SEED_DEMO_PASSWORD` as
secret env vars. `JWT_SECRET` is generated automatically and `APP_ENV=production` is set, so the startup check enforces a strong secret.

Notes: Render's free tier sleeps when idle (cold start about 50 s) and its disk is ephemeral, so SQLite resets on restart
(the seed re-creates the organisations and accounts). Use PostgreSQL for persistence.
**Diagnosing incidents:** `/api/health` reports DB and AI configuration, each AI call logs `comparison_id`, `error_code`, latency and tokens,
and unexpected errors return a reference id that matches the server log.

## Deploying to Vercel

`vercel.json` deploys two services from this repository: the Vite frontend and the FastAPI backend (`backend/`, entrypoint
`app.main:app`). `/api/*` goes to the backend and everything else to the frontend.

Set these in **Project → Settings → Environment Variables** (Production and Preview). Do not copy `.env.example` into the
dashboard: empty values are treated as unset, but required secrets must have real values.

| Variable | Required | Notes |
|---|---|---|
| `JWT_SECRET` | yes | 32+ random characters. A hosted deployment refuses to serve the API without it |
| `SEED_DEMO_PASSWORD` | yes | Password for the four demo accounts |
| `GROQ_API_KEY` | yes, for AI | Restricted key; server-side only |
| `DATABASE_URL` | recommended | Hosted PostgreSQL (e.g. Neon). Without it the app uses temporary SQLite |

**Persistence:** Vercel functions have a read-only filesystem and no shared disk. With no `DATABASE_URL` the app keeps a
temporary SQLite file in the system temp folder: it works for a quick demo, but each serverless instance has its own copy
and it is lost on restart, so uploads and decisions can disappear. `/api/health` reports `"persistent": false` in that state.
PostgreSQL support is implemented (schema compiles for PostgreSQL, URLs are normalised) but has not been run against a live
Postgres server in this repository.

**Checking a deployment:** open `/api/health`. `status` is `ok` when ready, or `misconfigured` with a list of problems
(variable names only, never values).

## Status, time spent and known limitations

- **Time spent:** about 1 hour of build time (planning done separately).
- **Status:**
  - **Cloud deployment:** Dockerfile and `render.yaml` are ready, but the app has not been deployed and no public URL exists yet.
  - **Live Groq call: verified** on the Cedar Heights briefs. It returns exactly the 3 changes (facade, clubhouse area, gallery date; apartment mix correctly omitted), all evidence verified, about 1.8 s and roughly 1,500 tokens (about $0.0008). Groq's free plan has low limits on `gpt-oss-120b` (about 10 requests/min, 100/day), which is enough for the demo.
  - **Provider choice:** the brief asks for the OpenAI API. Groq is used at the candidate's choice; OpenAI remains a one-line switch (`AI_PROVIDER=openai`).
- **Limitations:**
  - No refresh tokens or login throttling.
  - Comparisons run inside the request (with a 30 s timeout) rather than in a job queue.
  - Scanned PDFs (no text layer) are rejected rather than OCR'd.
  - No Alembic migrations.
  - Departments with no users (e.g. Sales in the seed) are recorded on the change but have no one to alert.
- **Before an enterprise release:** PostgreSQL + RLS, SSO, background job queue, object storage for files, rate limiting,
  audit export, prompt regression suite, continuous deployment, observability (traces/metrics).

## Third-party code

All code is original to this repository. Third-party libraries are used through their public
APIs: FastAPI, SQLAlchemy, Pydantic, PyJWT, bcrypt, pypdf, OpenAI Python SDK (used for both Groq and OpenAI), React, React Router, Three.js,
GSAP, Vite and Tailwind CSS. Fonts: Cormorant Garamond, Source Sans 3 and IBM Plex Mono (SIL Open Font License, self-hosted via Fontsource).
The full list with licences is in the app at `/copyright`.

## License

No licence has been chosen yet, so all rights are reserved by the author by default. The application's Terms,
Privacy and Cookie pages describe how the running app behaves; they are not a licence for this source code.
