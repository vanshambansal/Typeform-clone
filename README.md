# Typeform clone

An SDE full-stack assignment to recreate Typeform's core creator and respondent journeys with close visual and functional similarity. The builder and polished, animated one-question-at-a-time respondent experience are the highest-emphasis parts of the brief.

**Status:** documentation established; architecture discussion pending; no application implementation, dependency installation or deployment has started.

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

There is no application to install or run yet. Verified local runtimes are Node.js 22.18.0 and Python 3.12.5; preserve them if compatible with selected dependencies.

The assignment requires eventual `frontend/` and `backend/` directories; neither exists yet. Runnable setup, environment-variable instructions, migrations, seed data and verification commands will be documented as they are implemented and checked.

The README will also include the approved architecture overview, schema summary, API overview and assumptions, linking to detailed documentation. None is finalised yet.

Delivery requires a public GitHub repository and hosted working demo. Repository remote and deployment URLs have not been established. Hosting must be completely free with persistent native SQLite storage; Railway Free and alwaysdata are candidates, not approved deployment selections.
