# Typeform clone

An SDE full-stack assignment to recreate Typeform's core creator and respondent journeys with close visual and functional similarity. The builder and polished, animated one-question-at-a-time respondent experience are the highest-emphasis parts of the brief.

**Status:** architecture approved; incremental implementation starting. Deployment and exact visual fidelity are not yet verified.

## Documentation

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Working instructions, engineering and verification standards |
| [Requirements](docs/REQUIREMENTS.md) | Assignment scope, acceptance criteria and evaluation |
| [Architecture](docs/ARCHITECTURE.md) | Approved boundaries and outstanding design discussions |
| [Design system](docs/DESIGN_SYSTEM.md) | Research evidence, visual references and UI verification approach |
| [Decisions](docs/DECISIONS.md) | Approved technology choices and trade-offs |
| [Progress](docs/PROGRESS.md) | Current handoff, verification status and next work |

## Agreed technology direction

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS, customised shadcn/ui and appropriate Radix primitives; custom Typeform-specific interfaces.
- Interaction: Sonner, Motion and dnd-kit; Lucide icons/custom SVG where appropriate.
- Data and validation: native fetch, TanStack Query, React state/reducers and Zod. Detailed state ownership is pending; Zustand is conditional.
- Backend: Python, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic and Uvicorn.
- Storage: native SQLite with an original schema, still to be designed.
- Tooling: npm, pip/venv, Git/GitHub; focused pytest/HTTPX and Playwright verification; TypeScript, ESLint, Prettier and Ruff checks when configured.

These are choices, not an installed dependency list. Exact package versions and application structure have not been selected. See [decision details](docs/DECISIONS.md).

## Setup and delivery status

Verified local runtimes are Node.js 22.18.0 and Python 3.12.5. The foundation is runnable; creator/respondent business features are being added incrementally.

Backend (from `backend/`): create/activate a Python virtual environment, install `requirements-dev.txt` with constraints from `requirements.lock`, run `python -m alembic upgrade head`, then `python -m uvicorn app.main:app --reload`. On Windows the project environment interpreter is `.venv\Scripts\python.exe`; on Linux/macOS use `.venv/bin/python`. Health: `http://127.0.0.1:8000/api/v1/health`; API docs: `/docs`. Tests: `python -m pytest`; lint: `ruff check .`.

Frontend (from `frontend/`): `npm ci`, then `npm run dev`. Open `http://127.0.0.1:3000`. Checks: `npm run lint`, `npm run typecheck`, `npm run build`. Copy `.env.example` if overriding the API URL. Both processes must run for features requiring persistence.

Approved architecture/schema/API contracts and flows are in [ARCHITECTURE](docs/ARCHITECTURE.md). SQLite defaults to `backend/data/typeform.db`, ignored by Git. Migrations are explicit and the app never automatically wipes or seeds data.

Delivery requires a public GitHub repository and hosted working demo. Repository remote and deployment URLs have not been established. Hosting must be completely free with persistent native SQLite storage; Railway Free and alwaysdata are candidates, not approved deployment selections.
