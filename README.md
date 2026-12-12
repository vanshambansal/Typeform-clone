<h1 align="center">Typeform Clone</h1>

<p align="center">
  Create forms. Publish conversations. Explore responses.
</p>

<p align="center">
  <a href="https://typeform-clone-wine.vercel.app/"><strong>Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs">API Documentation</a>
  &nbsp;·&nbsp;
  <a href="docs/SCREENSHOTS.md">Screenshots</a>
</p>

A full-stack recreation of Typeform's workspace, form builder and conversational respondent experience, built with **Next.js, TypeScript, FastAPI and SQLite**.

![Form builder with inline editing, question outline and settings](docs/screenshots/builder.png)

> **Try the demo:** open a sample form to preview the experience, or create your own form to explore the builder. The creator workspace is shared and has no login; use synthetic data.

## Features

- **Form management:** create, rename, duplicate and delete forms; search, sort and switch between list and grid views.
- **Form builder:** add, edit, delete and drag-reorder questions and choices; configure descriptions, required answers and text limits.
- **Live preview:** try the respondent experience on desktop, tablet and mobile without saving test responses.
- **Publishing and sharing:** autosave drafts, publish to a stable public link, and close or reopen response collection.
- **Respondent experience:** one question at a time, animated transitions, keyboard navigation, progress, validation and a thank-you screen.
- **Results:** view submissions, inspect individual answers and review per-question summaries with historical version filters.

**Question types:** Short Text, Long Text, Multiple Choice, Dropdown, Email, Number, Yes/No and Rating. File Upload is included as a bonus.

### Implemented bonuses

- Conditional branching
- Custom colours, fonts and backgrounds
- CSV export
- Partial-response tracking and completion rate
- File uploads
- Persistent creator dark mode, with light mode as the default

[Feature coverage and supported limits](docs/FEATURES.md) · [Application screenshot gallery](docs/SCREENSHOTS.md)

## Technology stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui and Radix |
| State and interactions | TanStack Query, editor reducer, dnd-kit, Motion and Sonner |
| Backend | FastAPI, Pydantic and SQLAlchemy |
| Database | Native SQLite with Alembic migrations |
| Hosting | Vercel frontend; Azure VM with systemd and Caddy HTTPS |

## Local setup

**Prerequisites:** Git, Node.js/npm and Python 3.12. Verified with Node **22.18.0** and Python **3.12.5**. No cloud account or API key is required.

### 1. Clone the repository

```sh
git clone https://github.com/vanshambansal/Typeform-clone.git
cd Typeform-clone
```

### 2. Start the backend

Choose your operating system below. Run these commands from the repository root and keep the terminal open.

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

The seed command is optional. It creates two published sample forms and 13 synthetic responses.

### 3. Start the frontend

Open a second terminal at the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)**. The API runs on port **8000**, with interactive documentation at **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**.

Local defaults connect both services without environment files. To override them, copy the tracked examples to ignored `frontend/.env.local` and `backend/.env`. Set `NEXT_PUBLIC_API_BASE_URL` before building a deployed frontend.

[Detailed setup and command explanations](docs/SETUP.md) · [Environment variables and deployment](docs/DEPLOYMENT.md)

## Architecture

```mermaid
flowchart LR
    UI["Next.js UI in the browser"] -->|"JSON over HTTPS"| API["FastAPI"]
    API -->|"SQLAlchemy transactions"| DB[("Persistent SQLite")]
```

The browser calls FastAPI directly. The frontend owns presentation and interaction state; backend services own validation, publishing and persistence.

Drafts autosave with revision checks. Publishing creates an immutable version, keeping existing responses tied to the questions and choices originally answered. Submission retry keys prevent duplicate responses after a lost acknowledgement.

```text
frontend/           Application routes, feature modules, UI components and browser tests
backend/            API, services, validation, models, migrations and backend tests
docs/               Technical documentation and application screenshots
.github/workflows/  Continuous integration
```

[Architecture, responsibilities and code flow](docs/ARCHITECTURE.md)

## Database design

The relational schema contains eight tables:

- **Form definitions:** `forms`, `form_versions`, `questions` and `question_options`.
- **Collected data:** `submissions`, `answers`, `attachments` and `response_sessions`.

Foreign keys, unique constraints and typed-answer checks protect version ownership and response integrity. Attachment bytes are stored in SQLite alongside their answers. The deployed database lives outside the application checkout.

[Entity-relationship diagram, fields and constraints](docs/DATABASE.md)

## API overview

All application endpoints use the `/api/v1` prefix.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET / POST` | `/forms` | List or create forms |
| `GET / PUT` | `/forms/{id}/draft` | Read or save a draft |
| `POST` | `/forms/{id}/publish` | Publish a saved revision |
| `POST` | `/public/forms/{slug}/responses` | Submit a response |
| `GET` | `/forms/{id}/responses` | Read collected responses |
| `GET` | `/forms/{id}/summary` | Read question summaries |

[Complete API contracts and payloads](docs/API.md) · [Live interactive documentation](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs)

## Testing

The verification recorded on **13 December 2026** includes:

- **57 backend tests** for validation, database constraints, publishing, history, retries and bonus features.
- **24 browser journeys**, passing both locally and on the deployed Vercel/Azure application.
- TypeScript, ESLint, Prettier, Ruff and production-build checks.
- GitHub Actions verification on pushes and pull requests.

[Testing commands and verification report](docs/TESTING.md) · [GitHub Actions](https://github.com/vanshambansal/Typeform-clone/actions/workflows/verify.yml)

## Assumptions and limitations

- The creator uses one shared workspace without authentication or collaboration.
- Branching supports forward-only equality rules on Multiple Choice, Dropdown and Yes/No.
- Uploads accept PDF, PNG and JPEG files up to 2 MB each, with at most three upload questions per form.
- Partial recovery restores acknowledged valid answers in the same browser tab. Completion rate uses tracked sessions; page views and completion duration are not measured.
- Integrations, payments, embeds, AI and additional original question types are labelled placeholders.
- Visual references informed the UI; exact pixel/motion parity and real-device/cross-browser certification are not claimed.

Deployment configuration, safe updates, backups and rollback are documented in the [deployment guide](docs/DEPLOYMENT.md).

## Attribution

This educational project is not affiliated with Typeform. Typeform retains ownership of its brand assets. Third-party fonts, components, icons and Swagger UI assets are documented in [Attribution and licences](docs/ATTRIBUTION.md).