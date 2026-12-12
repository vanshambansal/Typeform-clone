# Typeform Clone

A conversational form builder with a Typeform-inspired workspace, inline editing and one-question-at-a-time responses. Built for a full-stack engineering assignment with **Next.js, TypeScript, FastAPI and native SQLite**.

**[Open live demo](https://typeform-clone-wine.vercel.app/)** | [Interactive API](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs) | [Feature coverage](docs/FEATURES.md)

The creator is a shared demonstration workspace without authentication. Use synthetic data and create your own form to explore editing. Existing sample forms make the respondent and results flows immediately available.

![Inline form builder with question outline, editable choices and settings](docs/screenshots/builder.png)

## Features

- **Workspace:** create, rename, duplicate and delete forms; search, sort and switch list/grid views.
- **Builder:** eight required question types, inline editing, drag sorting, required/help text, text limits and desktop/tablet/mobile preview.
- **Publishing:** revision-checked autosave, private drafts, explicit publication, stable links and close/reopen controls.
- **Respondent:** focused questions, transitions, keyboard navigation, progress, validation and backwards navigation.
- **Results:** historical answers, version filters, search, summaries, partials, attachment downloads and CSV export.

All **six assignment bonuses** are implemented: conditional branching, custom themes, CSV export, partial tracking/completion rate, file upload and persistent creator dark mode. New visitors start in light mode. [Supported scope and limits](docs/FEATURES.md).

## Application tour

| Workspace | Respondent |
| --- | --- |
| ![Workspace with searchable forms](docs/screenshots/workspace.png) | ![Focused respondent flow](docs/screenshots/respondent.png) |

| Sharing | Results |
| --- | --- |
| ![Publication and public link](docs/screenshots/sharing.png) | ![Historical response table](docs/screenshots/results.png) |

Screenshots use synthetic data from the actual application. [Full gallery](docs/SCREENSHOTS.md).

## Stack and architecture

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, customised shadcn/Radix controls |
| State and interaction | TanStack Query, editor reducer, dnd-kit, Motion, Sonner |
| Backend | FastAPI, Pydantic, synchronous SQLAlchemy, Alembic |
| Storage | Native SQLite, including capped attachment bytes |
| Verification | pytest/HTTPX, Ruff, Playwright, TypeScript, ESLint, Prettier, GitHub Actions |
| Hosting | Vercel frontend; Azure VM with systemd and Caddy for the API |

The browser calls FastAPI directly. Next.js handles routes and presentation; Python services validate requests and own database transactions. Publishing copies an immutable version, so later edits cannot change historical answers. Retry keys prevent duplicate submissions after a lost acknowledgement.

Eight tables hold forms, versions, questions, choices, submissions, answers, attachments and partial sessions. [Architecture and code flow](docs/ARCHITECTURE.md) | [Database diagram and constraints](docs/DATABASE.md).

The API is under `/api/v1`: `POST /forms` creates a draft, `PUT /forms/{id}/draft` saves it, `POST /forms/{id}/publish` publishes, and `POST /public/forms/{slug}/responses` submits answers. [Complete contracts and payloads](docs/API.md).

## Run locally

Requires Git, Node.js/npm and Python 3.12. Verified versions: **Node 22.18.0 / Python 3.12.5**. No cloud account or API key is required.

```sh
git clone https://github.com/vanshambansal/Typeform-clone.git
cd Typeform-clone
```

<details>
<summary><strong>Backend - terminal 1 (Windows PowerShell)</strong></summary>

Start from the repository root:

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
<summary><strong>Backend - terminal 1 (Linux/macOS)</strong></summary>

Start from the repository root:

```sh
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt -c requirements.lock
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m scripts.seed
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

</details>

In a **second terminal at the repository root**:

```sh
cd frontend
npm ci
npm run dev
```

Keep both servers running. Open [the workspace](http://127.0.0.1:3000) and [local API docs](http://127.0.0.1:8000/docs). Seeding is optional; it adds two published forms and 13 synthetic responses. [Detailed setup, command explanations and everyday restarts](docs/SETUP.md).

Local defaults connect ports 3000 and 8000 without `.env` files. The tracked examples are templates. For overrides, use ignored `frontend/.env.local` and `backend/.env`; hosted variables are configured in each service. Set `NEXT_PUBLIC_API_BASE_URL` before building the frontend. [Environment variables and deployment](docs/DEPLOYMENT.md).

## Verification

**57 backend tests and 24 browser journeys**, plus type, lint, formatting and production-build checks. All 24 journeys also passed against the deployed Vercel/Azure application on 2026-12-13. Coverage includes publication/history, validation, retries, autosave conflicts, all question types, bonuses, responsive controls, refresh and self-hosted Swagger. [Verification report and commands](docs/TESTING.md) | [GitHub Actions](https://github.com/vanshambansal/Typeform-clone/actions/workflows/verify.yml).

## Deployment and documentation

The frontend is hosted on Vercel. The API runs on an Azure VM behind Caddy HTTPS, supervised by systemd. SQLite resides outside the checkout so updating application code preserves data. [Configuration, safe updates, backups and rollback](docs/DEPLOYMENT.md).

| Guide | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Responsibilities, state ownership, code map and publication sequence |
| [Database](docs/DATABASE.md) | ER diagram, constraints and historical integrity |
| [API](docs/API.md) | Routes, write payloads and error contracts |
| [Features](docs/FEATURES.md) | Assignment requirements, bonuses and boundaries |
| [Testing](docs/TESTING.md) | Local/hosted checks and CI |

## Assumptions and limits

One shared creator workspace; no login or collaboration. Branching is forward-only equality on choice/dropdown/yes-no. Uploads accept PDF/PNG/JPEG up to 2 MB each, with at most three upload questions per form. Partial recovery is for acknowledged valid answers in the same tab. Views and completion duration are not tracked; completion rate uses real tracked sessions. Integrations, payments, embeds, AI and additional original question types are labelled placeholders. Exact pixel/motion parity and real-device/cross-browser certification are not claimed.

## Attribution

Inter uses the [SIL Open Font License](frontend/public/fonts/OFL.txt), from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/inter). [shadcn/ui](https://github.com/shadcn-ui/ui) and [Radix](https://github.com/radix-ui/primitives) use MIT; [Lucide](https://github.com/lucide-icons/lucide) uses ISC. Bundled [Swagger UI assets](backend/app/static/docs/README.md) include Apache-2.0 and third-party notices. Brand artwork references the [official Typeform homepage](https://www.typeform.com/) for this educational assignment; Typeform owns its brand and no open-source license for that artwork is asserted. This project is not affiliated with Typeform.
