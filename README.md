# Typeform Clone

Build a form, publish a conversation, and explore the responses.

A full-stack assignment built with **Next.js, TypeScript, FastAPI and native SQLite**. It recreates Typeform's workspace, inline form builder and one-question-at-a-time respondent experience, with immutable publications that preserve historical answers.

[Repository](https://github.com/vanshambansal/Typeform-clone) | [Architecture](docs/ARCHITECTURE.md) | [API](docs/API.md) | [Feature coverage](docs/FEATURES.md) | [Testing](docs/TESTING.md)

**Demo status:** verified locally. A hosted URL will be added after deployment and persistence checks. The creator is a shared demo workspace without authentication; use synthetic data.

![Form builder with inline question and choice editing](docs/screenshots/builder.png)

## What you can do

- Create, search, sort, rename, duplicate and delete forms; switch between list and grid views.
- Build with short text, long text, email, number, multiple choice, dropdown, yes/no and rating questions, plus file upload.
- Drag questions and choices, edit inline, set required/help text and text limits, and preview on desktop, tablet or mobile.
- Autosave drafts with revision conflict protection; explicitly publish changes to a stable public link.
- Answer with keyboard shortcuts, validation, progress, branching and backwards navigation.
- Inspect historical responses, search answers, review summaries and partials, download files and export CSV.

All six assignment bonuses are implemented within [documented limits](docs/FEATURES.md): conditional branching, custom themes, CSV export, partial tracking/completion rate, file upload and persistent creator dark mode.

## Screenshots

Captures use synthetic demonstration data from the running application. [View the complete gallery](docs/SCREENSHOTS.md).

| Workspace | Respondent |
| --- | --- |
| ![Workspace](docs/screenshots/workspace.png) | ![Respondent](docs/screenshots/respondent.png) |

| Sharing | Results |
| --- | --- |
| ![Sharing](docs/screenshots/sharing.png) | ![Results](docs/screenshots/results.png) |

## Technology

| Area | Implementation |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, customised shadcn/Radix controls |
| Interaction and state | TanStack Query, reducer-owned editor state, dnd-kit, Motion, Sonner |
| Backend | FastAPI, Pydantic, synchronous SQLAlchemy sessions |
| Persistence | SQLite, Alembic migrations; capped attachment bytes stored with responses |
| Verification | pytest/HTTPX, Ruff, Playwright, TypeScript, ESLint, Prettier, GitHub Actions |

## Run locally

Verified with Node **22.18.0**, Python **3.12.5** and npm. Keep those compatible versions. No external service or API key is needed. Run both processes.

Windows PowerShell, from the repository root:

```powershell
py -3.12 -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt -c backend/requirements.lock
cd backend
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m scripts.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

On Linux/macOS, replace the environment creation/install/backend commands with:

```sh
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt -c backend/requirements.lock
cd backend
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m scripts.seed
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Open [workspace](http://127.0.0.1:3000), [API docs](http://127.0.0.1:8000/docs) or [readiness](http://127.0.0.1:8000/api/v1/health). Start with Customer feedback or Event registration. Seed runs skip existing fixture forms and preserve unrelated work; the application never seeds at startup.

For a production frontend locally, stop the development frontend and run `npm run build`, then `npm run start` from `frontend/`.

## How it works

The browser calls FastAPI directly. Next.js owns routes and presentation; Python services own validation, publication and transactions. Eight tables represent forms, versions, questions, choices, submissions, answers, attachments and partial sessions.

1. **Edit:** UI -> reducer -> serial autosave -> revision-checked draft transaction.
2. **Publish:** flush saves -> validate -> copy an immutable version -> activate the stable public link.
3. **Respond:** pin a published version -> validate its reachable questions -> store answers/files atomically. Retry keys prevent duplicate responses.
4. **Review:** read the submitted version's definition for historical labels, summaries, details and CSV.

[Architecture and code map](docs/ARCHITECTURE.md) | [Database diagram and constraints](docs/DATABASE.md) | [API routes and payloads](docs/API.md)

## Repository guide

```text
frontend/          Application routes, feature modules, UI components and browser tests
backend/           API, validation/services/models, migrations, seed and backend tests
docs/              Public technical documentation and application screenshots
.github/workflows/ Automated verification
```

## Configuration and verification

Local defaults require no external account or API key. Environment examples: [backend](backend/.env.example), [frontend](frontend/.env.example). SQLite files, environments, dependencies and generated test/build output are excluded from Git.

- `DATABASE_PATH`: persistent SQLite file (default `backend/data/typeform.db`).
- `CORS_ORIGINS`: allowed frontend origins.
- `NEXT_PUBLIC_API_BASE_URL`: browser-accessible API URL ending in `/api/v1`, set before building the frontend.

Local verification: **56 backend tests and 21 browser journeys**, plus type, lint, format and production-build checks. [Testing commands and coverage](docs/TESTING.md). CI runs on push/pull requests using a pinned Ubuntu 24.04 runner. See the [latest GitHub Actions results](https://github.com/vanshambansal/Typeform-clone/actions/workflows/verify.yml) for remote verification.

## Assumptions and limits

- One shared creator workspace; no login, visitor isolation or collaboration.
- Draft edits stay private until publication. Closing stops new responses while preserving history.
- Partial resume restores acknowledged valid answers in the same tab; no offline or cross-device recovery.
- Branching is forward-only equality on choice/dropdown/yes-no. Uploads accept PDF/PNG/JPEG up to 2 MB each, with at most three upload questions per form.
- Views and completion duration are not tracked. Completion rate uses real tracked sessions, excluding unknown historical starts.
- Integrations, payments, embed widgets, AI and additional original question types are explicit placeholders.
- Visual references informed the implementation; comprehensive pixel identity, motion parity and real-device/cross-browser certification are not claimed.

## Deployment

Hosting is pending. The backend needs persistent native SQLite storage; the frontend needs a public backend URL. [Deployment configuration and release verification](docs/DEPLOYMENT.md) describes the remaining gates. Automatic deployment and release tags will follow a verified hosted release.

## Attribution

Inter is distributed under its [SIL Open Font License](frontend/public/fonts/OFL.txt), sourced from the [Google Fonts Inter directory](https://github.com/google/fonts/tree/main/ofl/inter). UI primitives/components originate from the [shadcn/ui](https://github.com/shadcn-ui/ui) and [Radix](https://github.com/radix-ui/primitives) projects (MIT); icons use [Lucide](https://github.com/lucide-icons/lucide) (ISC). Brand SVG artwork in `frontend/public/brand/` and the derived favicon reference the [official Typeform homepage](https://www.typeform.com/), inspected 2026-12-12, for this educational assignment. Typeform owns its brand; no open-source license for that artwork is asserted. This clone is not affiliated with Typeform.
