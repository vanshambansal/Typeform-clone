# Engineering decisions

Recorded 2026-12-12 from user approvals in the planning conversation. These are decisions about direction, not claims of installed packages or completed features. Exact application package versions are unselected.

## Approved

| ID | Decision | Reason, alternative and consequence |
| --- | --- | --- |
| DEC-01 | Use Next.js App Router/React/TypeScript, FastAPI/Python and native SQLite with our own schema. | Meets the mandated stack. FastAPI is chosen over the permitted Django alternative. The developer has Node backend experience and is new to Python/FastAPI, so code and explanations must remain straightforward. |
| DEC-02 | Use Tailwind/CSS variables, customised shadcn/ui, suitable Radix primitives and custom Typeform interfaces; Sonner for notifications. | Combines reusable controls with close product-specific styling. Unmodified library layouts would not meet the fidelity goal. |
| DEC-03 | Use Motion for coordinated transitions, CSS for simple transitions and dnd-kit for reordering. | Supports the assignment's interaction emphasis. Select compatible package versions/families; do not install duplicate animation stacks or mix incompatible dnd-kit families. |
| DEC-04 | Use native fetch, TanStack Query and Zod; start local state with React state/reducers. | Avoids an additional HTTP client and keeps validation/data handling explicit. Cache rules and state ownership are pending; Zustand remains conditional rather than a default dependency. |
| DEC-05 | Use Pydantic v2, SQLAlchemy 2.x, Alembic and Uvicorn with FastAPI. | Provides explicit validation, persistence and schema evolution. Exact models, transaction design, connection strategy and migrations are still to be discussed. |
| DEC-06 | Use npm and pip/venv; preserve compatible existing runtimes. | Node.js 22.18.0 and Python 3.12.5 were detected. Additional package managers, Docker and routine upgrades are unnecessary unless a concrete need emerges. |
| DEC-07 | Verify with focused pytest/HTTPX and Playwright checks plus type/lint/format checks using TypeScript, ESLint, Prettier and Ruff when configured. | Protect important behaviour without implementation-mirroring tests or arbitrary coverage targets. Vitest, charting libraries, additional form/state libraries and other dependencies are conditional. |
| DEC-08 | Require completely free hosting and persistent native SQLite; evaluate Railway Free and alwaysdata. | User preference supersedes third-party paid-hosting recommendations. Neither candidate is approved. Verify runtime support, resource/sleep limits and data retention across restart/redeployment before selection. |
| DEC-09 | Prioritise required functionality, fidelity, modularity and interview explainability before bonuses. | The brief emphasises builder/respondent experience but provides no scoring weights. Extra features must not displace core polish. |
| DEC-10 | Maintain seven concise documents, bounded increments, meaningful verification, developer explanations and genuine milestone commits. | Enables independent resumption and understandable progress. Avoid duplicate documents, generated bulk application work and fabricated commit history. See AGENTS for execution rules. |

Lucide icons/custom SVG are the working icon direction; fonts must follow verified references. No additional authentication service, AI service, Typeform API integration or paid design tool is required for the currently agreed scope.

## Approved implementation plan

- DEC-11: Shared demo creator/workspace without real authentication/isolation. All mandatory features plus search, question duplication and desktop/mobile preview; bonuses deferred.
- DEC-12: Six relational tables with mutable drafts, immutable publications and version-specific responses, with database-enforced relationship coherence instead of published JSON documents.
- DEC-13: Full-draft autosave preserves IDs, checks revisions and retains dirty local state. Publication is explicit, transactional and repeatable per saved revision.
- DEC-14: Respondents pin their opened version. Request keys protect retries. Unpublish preserves history; confirmed form deletion removes data deliberately.
- DEC-15: Router/schema/service/model backend, feature-based frontend, shared question presentation and isolated editor/runtime/preview state. See ARCHITECTURE for approved contracts/flows.

## Remaining verification gates

Exact package versions are pinned during compatibility preflight. Hosting stays provisional by explicit user choice. Authenticated captures/measured tokens are required for final visual-fidelity claims.

When a material choice changes, mark the old entry superseded and record the replacement and reason. Do not rewrite history as though an earlier choice was never made.
