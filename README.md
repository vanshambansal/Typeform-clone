<h1 align="center">Typeform Clone</h1>

<p align="center">A form builder with a conversational, one-question-at-a-time experience.</p>

<p align="center">
  <a href="https://typeform-clone-wine.vercel.app/"><strong>Primary Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://typeform-clone-xm1k.vercel.app/"><strong>Backup Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="#api-overview">API Reference</a>
  &nbsp;·&nbsp;
  <a href="docs/SCREENSHOTS.md">Screenshots</a>
</p>

Built for the SDE full-stack assignment using **Next.js with TypeScript, Python/FastAPI and native SQLite**. The application recreates Typeform's creator workspace, inline builder, respondent flow and results screens.

[Public source repository](https://github.com/vanshambansal/Typeform-clone)

![Form builder with question outline, inline editing and contextual settings](docs/screenshots/builder.png)

> **Demo access:** no login is required. The creator workspace is shared; use synthetic data and create your own form when exploring edits. The primary and backup demos have independent databases.

[Features](#features) · [Setup](#local-setup) · [Architecture](#architecture) · [Database](#database-design) · [API](#api-overview) · [Testing](#testing-and-code-quality) · [Deployment](#deployment)

## Features

| Assignment area | Implemented behaviour |
| :--- | :--- |
| Form builder | Form title and ordered questions; add, edit, duplicate, delete and pointer/keyboard drag sorting; required toggle and description/help text |
| Question types | Short Text, Long Text, Multiple Choice, Dropdown, Email, Number, Yes/No and Rating |
| Live preview | Inline editing canvas and disposable desktop/tablet/mobile respondent preview; previews record no responses or tracking sessions |
| Form management | Create, rename, duplicate and delete; draft/published status, response counts, search, sorting and list/grid views |
| Publishing | Autosaved drafts, explicit publish/unpublish, stable shareable public link, close/reopen collection and persistent form definitions |
| Respondent flow | Full-screen questions, animated transitions, progress, keyboard/backwards navigation and client/server validation for required answers, email, numbers and question constraints |
| Submission and results | Persist responses before showing the thank-you screen; submission table, full response detail, historical version filters, answer search and per-question counts/distributions/numeric summaries |
| Typeform interface | Inline editing, modals, contextual settings and Sonner notifications; editable themes and thank-you title/message |

**Keyboard behaviour:** Enter advances intermediate questions; plain Enter inserts a newline in Long Text. Submit explicitly with the button or Ctrl/Cmd+Enter. Up/down arrows navigate outside editable fields and dropdowns; letter shortcuts select choices, and Y/N selects Yes/No.

### All six optional features

| Bonus | Actual supported scope |
| :--- | :--- |
| Conditional branching | Equality rules on Multiple Choice, Dropdown and Yes/No; forward question or ending targets, with server-side path validation and answer pruning when a branch changes |
| Custom themes | Question, answer, button, button-text and solid background colours; Inter, system or serif font; theme stored with each published version |
| CSV export | All responses for one selected publication, using historical labels, CSV quoting, UTF-8 BOM and formula-safe text; attachment filenames are exported |
| Partial tracking / completion rate | Save valid partial answers, show unfinished responses and restore acknowledged progress in the same tab; completion = completed tracked sessions / tracked starts |
| File Upload | One PDF/PNG/JPEG per upload question, up to 2 MiB each; at most three upload questions per publication; bytes and answers persist atomically in SQLite |
| Dark mode | Persistent creator appearance from the header/account menu; light by default; public forms use their published theme |

Additional refinements include character limits/placeholders, choice dragging, resizable outlines/results columns, publication history and previous/next response details. [Detailed feature coverage](docs/FEATURES.md).

## Technology stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, customised shadcn/ui and Radix controls |
| State and interaction | TanStack Query for server reads, reducer-owned editor state, dnd-kit, Motion and Sonner |
| Backend | FastAPI, Pydantic validation and synchronous SQLAlchemy sessions |
| Persistence | Native SQLite, Alembic migrations and attachment bytes stored with answers |
| Verification | pytest/HTTPX, Playwright, TypeScript, ESLint, Prettier, Ruff and GitHub Actions |
| Hosting | Two Vercel frontend projects; Azure VM primary API and Railway backup API |

## Local setup

Requires **Git, Node.js/npm and Python 3.12**. Verified versions: **Node 22.18.0** and **Python 3.12.5**. No cloud account, external database server or API key is required. Local browser tests additionally require Google Chrome.

### 1. Clone

```sh
git clone https://github.com/vanshambansal/Typeform-clone.git
cd Typeform-clone
```

The repository root contains `frontend/` and `backend/`.

### 2. Backend — terminal 1

Choose your OS. Start from the repository root and keep this terminal running.

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
cd backend
py -3.12 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements-dev.txt -c requirements.lock
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m scripts.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

</details>

<details>
<summary><strong>Linux / macOS</strong></summary>

```sh
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt -c requirements.lock
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m scripts.seed
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

</details>

These commands create an isolated environment, install constrained dependencies, migrate SQLite, optionally seed it, and start the API. Calling the environment's Python directly avoids activation steps.

On an empty database, `scripts.seed` creates **Customer feedback (8 responses)** and **Event registration (5 responses)**, covering all eight required question types. It skips existing fixture IDs and preserves unrelated forms. Omit the seed command for an empty workspace; the application never seeds at startup.

### 3. Frontend — terminal 2

Open another terminal at the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Keep both services running. Open the [workspace](http://127.0.0.1:3000), [API documentation](http://127.0.0.1:8000/docs) or [readiness endpoint](http://127.0.0.1:8000/api/v1/health). Stop services with Ctrl+C. Later starts need only the two server commands, plus migrations when the schema changes.

### Configuration

Local defaults connect ports 3000 and 8000 without environment files. For overrides, copy [backend/.env.example](backend/.env.example) to `backend/.env` and [frontend/.env.example](frontend/.env.example) to `frontend/.env.local`.

| Variable | Service | Purpose |
| :--- | :--- | :--- |
| `DATABASE_PATH` | Backend | SQLite file; defaults to `backend/data/typeform.db`. Relative values resolve against `backend/` |
| `CORS_ORIGINS` | Backend | Comma-separated exact frontend origins; local defaults allow localhost/127.0.0.1 on port 3000 |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend build | Public API URL ending in `/api/v1`; defaults to `http://127.0.0.1:8000/api/v1` |

The real environment files are Git-ignored; examples are templates. Restart after changes, and rebuild the frontend after changing its public API URL. [Detailed setup](docs/SETUP.md).

## Architecture

```mermaid
flowchart LR
    UI["Browser / Next.js UI"] -->|"HTTP + JSON"| API["FastAPI routes"]
    API --> Services["Services and validation"]
    Services -->|"SQLAlchemy"| DB[("SQLite")]
```

The browser calls FastAPI directly. Next.js owns routes and presentation; the editor reducer owns draft state, and TanStack Query handles creator server reads. Python services own validation, publication and database transactions. Preview reuses the respondent presentation with disposable state.

### Form lifecycle

```mermaid
flowchart LR
    D["Edit / autosave draft"] --> V["Preview"]
    V --> D
    D -->|"Publish"| P["Immutable publication"]
    P --> R["Respond / submit"]
    R --> H["Historical results"]
    P -->|"Edit draft"| D
    P -->|"Unpublish"| C["Collection closed"]
    C -->|"Publish saved revision"| P
```

Drafts and publications coexist. Autosave serialises writes after a 600 ms debounce and checks the expected revision; conflicts preserve local edits for review. Publishing flushes saves, validates the definition and copies questions/options to new IDs. Publishing an unchanged revision reuses its existing publication.

Respondents are pinned to the version they loaded. They may finish that version while the form remains open, even after another version is published. Closing blocks new submissions; previously accepted identical retries can still retrieve their receipt. Changing/deleting draft questions never rewrites historical answers. Duplication copies the draft with fresh IDs and remapped rules, without copying responses.

```text
frontend/           Routes, feature modules, shared components and browser tests
backend/            API, services, validation, models, migrations, seed and tests
docs/               Technical guides and application screenshots
.github/workflows/  Automated verification
```

[Component responsibilities and code flow](docs/ARCHITECTURE.md).

## Database design

Eight relational tables separate editable definitions, immutable publications and collected data.

```mermaid
erDiagram
    forms ||--o{ form_versions : contains
    form_versions ||--o{ questions : defines
    questions ||--o{ question_options : offers
    form_versions ||--o{ submissions : receives
    submissions ||--o{ answers : contains
    questions ||--o{ answers : identifies
    question_options o|--o{ answers : selects
    answers ||--o| attachments : stores
    form_versions ||--o{ response_sessions : tracks
    submissions o|--o| response_sessions : completes
```

| Table | Key fields and role |
| :--- | :--- |
| `forms` | `id` PK, unique `public_slug`, creation/update timestamps |
| `form_versions` | `id` PK, `form_id` FK, draft/published kind, content revision, publication number, active flag, title, theme/ending JSON |
| `questions` | `id` PK, `form_version_id` FK, position, type, title, description, required flag, settings/rules JSON |
| `question_options` | `id` PK, `question_id` FK, ordered position and label |
| `submissions` | `id` PK, `form_version_id` FK, request key and submitted timestamp |
| `answers` | Composite PK `(submission_id, question_id)`, version ID and exactly one text/number/boolean/option/file value |
| `attachments` | Composite PK/FK to an answer and binary file content; at most one attachment per answer |
| `response_sessions` | `id` PK, `form_version_id` FK, valid answers JSON, start/update timestamps and nullable unique completed-submission FK |

The ER diagram shows database cardinalities. Services create a draft with each new form; SQL does not enforce that every parent has a child row.

- Partial unique indexes allow at most one draft and one active publication per form, and one publication per saved revision. Publication numbers and ordered question/option positions are unique within their parent.
- Composite foreign keys bind each answer to its submission's version, its question's version and any selected option's question. Exactly one typed answer value is present; zero and false remain valid answers.
- A unique `(form_version_id, request_key)` prevents duplicate submissions. Identical retries return the original receipt; changed normalised answers produce a 409 conflict. File retries compare stored metadata, including the content hash.
- Explicit transactions reserve SQLite's writer before revision checks. Answers, attachments and session completion commit together; a completed session's partial payload is cleared.
- Unpublishing preserves history. Confirmed form deletion permanently removes its responses and definitions.

Settings/rules and theme/ending JSON hold small validated variations; questions, choices and answers remain relational. [Full schema and constraints](docs/DATABASE.md).

## API overview

Base path: `/api/v1`. Public frontend links use `/f/{slug}`. Interactive schemas: [Azure Swagger](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs) · [Railway Swagger](https://typeform-clone-production-2e6661a1.up.railway.app/docs).

| Method | Path after `/api/v1` | Behaviour |
| :--- | :--- | :--- |
| `GET / POST` | `/forms` | Paginated search/sort / create a form |
| `PATCH / DELETE` | `/forms/{form_id}` | Rename with expected revision / permanently delete |
| `GET / PUT` | `/forms/{form_id}/draft` | Read / replace a revision-checked draft |
| `POST` | `/forms/{form_id}/duplicate` | Copy the draft into a new form |
| `POST` | `/forms/{form_id}/publish` | Validate and activate a publication |
| `POST` | `/forms/{form_id}/unpublish` | Close collection while retaining history |
| `GET` | `/forms/{form_id}/versions` | Publication metadata and response counts |
| `GET` | `/public/forms/{slug}` | Current active published definition |
| `POST` | `/public/forms/{slug}/responses` | Validate and persist a pinned-version response |
| `POST` | `/public/forms/{slug}/sessions` | Save valid partial answers |
| `GET` | `/public/forms/{slug}/sessions/{session_id}` | Restore progress |
| `GET` | `/forms/{form_id}/responses` | Search/filter/paginate responses |
| `GET` | `/forms/{form_id}/responses/{submission_id}` | Full historical response detail |
| `GET` | `/forms/{form_id}/summary` | Per-question aggregates; requires `version_id` |
| `GET` | `/forms/{form_id}/export.csv` | Complete version export; requires `version_id` |
| `GET` | `/forms/{form_id}/activity` | Tracked completion counts and partial list |
| `GET` | `/forms/{form_id}/partials/{session_id}` | Partial response detail |
| `GET` | `/forms/{form_id}/responses/{submission_id}/files/{question_id}` | Download an attachment |
| `GET` | `/health` | API/database readiness |

Draft writes use `{expected_revision, draft}`; publish/duplicate use `{expected_revision}`. Submissions use `{version_id, request_key, session_id?, answers:[{question_id,value}]}`. Upload values use `{name, content_type, data}` with base64 data, validated against size, extension and file signature.

Errors use `{error:{code,message,field_errors,current_revision?}}`. Invalid input returns 422; revision/state/retry conflicts return 409; unavailable forms return 404. `/api/v1` alone has no handler and correctly returns 404. Swagger assets are self-hosted with pinned licences and no runtime CDN. [Payload examples and contracts](docs/API.md).

## Testing and code quality

Recorded on **13 December 2026** for application revision `e00cf13`:

| Check | Evidence |
| :--- | :--- |
| Backend | **57 tests passed**; Ruff lint/format passed locally |
| Browser | The same **24 journeys passed** locally, on Vercel/Azure and on Vercel/Railway |
| Frontend | TypeScript, ESLint, Prettier and production-build checks passed |
| Fresh Linux CI | [GitHub Actions run 49029029590](https://github.com/vanshambansal/Typeform-clone/actions/runs/49029029590) passed on Ubuntu 24.04 with pinned Node/Python versions |
| Railway restart persistence | Synthetic form, publication, response, attachment hash and completed session survived an owner-triggered service restart; the fixture was then removed |

Coverage includes all eight types, validation, publication/history, database constraints/migrations, retries, autosave conflicts, branching, themes, partials, files, CSV, preview isolation, drag sorting and responsive Results controls. Tests create and remove their own synthetic forms. Existing demo forms are preserved.

### Backend checks

From `backend/`, after installing development dependencies:

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
.venv/Scripts/python.exe -m pytest
.venv/Scripts/python.exe -m ruff check .
.venv/Scripts/python.exe -m ruff format --check .
```

</details>

<details>
<summary><strong>Linux / macOS</strong></summary>

```sh
.venv/bin/python -m pytest
.venv/bin/python -m ruff check .
.venv/bin/python -m ruff format --check .
```

</details>

### Frontend and browser checks

From `frontend/` after `npm ci`:

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run test:e2e
```

Local browser tests select installed Google Chrome and start missing services or reuse existing ones. When starting their own backend, they use `backend/data/e2e.db`; reused services keep their configured database. To test a production frontend, stop its dev server, run `npm run build` and `npm run start`, then run `npm run test:e2e` in another frontend terminal. Keep the API running separately.

CI installs Chromium with `npx playwright install --with-deps chromium` and uses the CI runner configuration. Windows and Ubuntu checks have execution evidence; macOS commands use the platform's virtual-environment paths but were not executed on a Mac. Browser verification uses Chrome/Chromium and viewport emulation.

GitHub Actions runs dependency installation, backend checks, frontend checks/build and browser journeys on push/pull requests. [Complete verification report](docs/TESTING.md).

## Deployment

```mermaid
flowchart TB
    subgraph Primary["Primary deployment"]
        direction LR
        PB["Browser"] --> PF["Vercel UI"]
        PB --> PA["Azure: Caddy / FastAPI"]
        PA --> PD[("Azure SQLite")]
    end
    subgraph Backup["Backup deployment"]
        direction LR
        BB["Browser"] --> BF["Vercel UI"]
        BB --> BA["Railway: FastAPI"]
        BA --> BD[("Railway SQLite")]
    end
```

| Deployment | Frontend | Backend readiness |
| :--- | :--- | :--- |
| Primary | [typeform-clone-wine.vercel.app](https://typeform-clone-wine.vercel.app/) | [Azure API health](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/api/v1/health) |
| Backup | [typeform-clone-xm1k.vercel.app](https://typeform-clone-xm1k.vercel.app/) | [Railway API health](https://typeform-clone-production-2e6661a1.up.railway.app/api/v1/health) |

Azure runs Uvicorn through `typeform.service`, with Caddy HTTPS and SQLite outside the checkout. Railway is configured with a `/data` volume and `DATABASE_PATH=/data/typeform.db`. Each frontend uses its corresponding backend URL and each backend permits its frontend origin.

The frontend API variable uses the chosen backend's HTTPS origin followed by `/api/v1`.

The Railway restart test retained form/response/file/session data. A separate Railway redeploy persistence test has not been performed.

The databases are independent: forms, response data and public links are specific to their deployment. The backup is a separate demonstration environment; switching demos does not synchronise data. Keep code versions aligned and back up SQLite before backend updates or migrations.

[Environment configuration, safe updates, backups and rollback](docs/DEPLOYMENT.md).

## Assumptions and limitations

- One shared creator workspace with no login, tenant isolation or collaboration; public respondents need no account.
- Multiple Choice and Dropdown store one selected option. Branching is forward-only equality; themes use three font options and solid backgrounds.
- A tracked start is a partial-save session or final submission, not a page view. Historical responses without tracking sessions are excluded from the completion denominator. Views and completion duration are unavailable.
- Same-tab progress recovery covers acknowledged valid answers; there is no offline draft recovery or cross-device resume.
- Upload limits are 2 MiB/file and three upload questions. File signature checks are not antivirus scanning.
- Integrations/webhooks, collaboration, payments, embeds, AI and additional original question types are labelled placeholders.
- The implementation follows measured Typeform references; exact pixel/motion parity, real-device/Safari certification and production-scale load testing are not claimed.

## Attribution

An educational assignment project, unaffiliated with Typeform. Typeform owns its brand assets. Third-party fonts, components, icons and bundled Swagger UI licences are documented in [Attribution and licences](docs/ATTRIBUTION.md).
