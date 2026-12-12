# Engineering decisions

Recorded 2026-12-12 from user approvals and implementation verification. Package versions are now pinned in the npm lockfile and Python requirements/lock files; current completion belongs in PROGRESS.

## Approved

| ID | Decision | Reason, alternative and consequence |
| --- | --- | --- |
| DEC-01 | Use Next.js App Router/React/TypeScript, FastAPI/Python and native SQLite with our own schema. | Meets the mandated stack. FastAPI is chosen over the permitted Django alternative. The developer has Node backend experience and is new to Python/FastAPI, so code and explanations must remain straightforward. |
| DEC-02 | Use Tailwind/CSS variables, customised shadcn/ui, suitable Radix primitives and custom Typeform interfaces; Sonner for notifications. | Combines reusable controls with close product-specific styling. Unmodified library layouts would not meet the fidelity goal. |
| DEC-03 | Use Motion for coordinated transitions, CSS for simple transitions and dnd-kit for reordering. | Supports the assignment's interaction emphasis. Select compatible package versions/families; do not install duplicate animation stacks or mix incompatible dnd-kit families. |
| DEC-04 | Use native fetch, TanStack Query and Zod; local state uses React state/reducers. | Query owns server data, the builder reducer owns edits, and dedicated hooks own autosave/respondent behaviour. No Zustand dependency was needed. |
| DEC-05 | Use Pydantic v2, SQLAlchemy 2.x, Alembic and Uvicorn with FastAPI. | Provides explicit validation, persistence and schema evolution. The approved six-table relational design and transaction rules are recorded in ARCHITECTURE. |
| DEC-06 | Use npm and pip/venv; preserve compatible existing runtimes. | Node.js 22.18.0 and Python 3.12.5 were detected. Additional package managers, Docker and routine upgrades are unnecessary unless a concrete need emerges. |
| DEC-07 | Verify with focused pytest/HTTPX and Playwright checks plus type/lint/format checks using TypeScript, ESLint, Prettier and Ruff when configured. | Protect important behaviour without implementation-mirroring tests or arbitrary coverage targets. Vitest, charting libraries, additional form/state libraries and other dependencies are conditional. |
| DEC-08 | Require completely free hosting and persistent native SQLite; evaluate Railway Free and alwaysdata. | User preference supersedes third-party paid-hosting recommendations. Neither candidate is approved. Verify runtime support, resource/sleep limits and data retention across restart/redeployment before selection. |
| DEC-09 | Prioritise required functionality, fidelity, modularity and interview explainability before bonuses. | The brief emphasises builder/respondent experience but provides no scoring weights. Extra features must not displace core polish. |
| DEC-10 | Maintain seven concise documents, bounded increments, meaningful verification, developer explanations and genuine milestone commits. | Enables independent resumption and understandable progress. Avoid duplicate documents, generated bulk application work and fabricated commit history. See AGENTS for execution rules. |

Lucide icons/custom SVG are the working icon direction; fonts must follow verified references. No additional authentication service, AI service, Typeform API integration or paid design tool is required for the currently agreed scope.

## Approved implementation plan

- DEC-11: Shared demo creator/workspace without real authentication/isolation. All mandatory features plus search, question duplication and desktop/mobile preview. The initial bonus deferral was superseded by the user's explicit request to implement every bounded bonus.
- DEC-12: Initially six relational tables with mutable drafts, immutable publications and version-specific responses, with database-enforced relationship coherence instead of published JSON documents. DEC-21/22 extend this to eight tables for partial sessions and attachments.
- DEC-13: Full-draft autosave preserves IDs, checks revisions and retains dirty local state. Publication is explicit, transactional and repeatable per saved revision.
- DEC-14: Respondents pin their opened version. Request keys protect retries. Unpublish preserves history; confirmed form deletion removes data deliberately.
- DEC-15: Router/schema/service/model backend, feature-based frontend, shared question presentation and isolated editor/runtime/preview state. See ARCHITECTURE for approved contracts/flows.

## Remaining verification gates

Hosting stays provisional by explicit user choice. Further authenticated comparison is required for final visual-fidelity claims. The GitHub workflow is configured but has not run remotely.

## Implementation refinements within the approved plan

- DEC-16: Explicit SQLite BEGIN for reads and BEGIN IMMEDIATE for writes. Python's legacy driver otherwise skips real transactions for SELECT; consistent read snapshots and writer reservation protect counts, revision checks and retry handling. Tests exercise concurrent writers/retries.
- DEC-17: Reuse the same respondent presentation for full preview; each preview captures an isolated draft snapshot and simulates submission. Preview has no endpoint and creates neither partial sessions nor completed responses.
- DEC-18: Bundle openly licensed Inter locally for form content; creator UI uses the measured system-font stack. No proprietary font copying or build-time font download.
- DEC-19: Keep the compatible legacy dnd-kit core/sortable/utilities family together. Do not mix its APIs with the newer dnd-kit package family.
- DEC-20: Browser link save guards run in capture phase before route navigation; unresolved saves stop the action and keep local edits available. Browser back/unload protection remains best effort.
- DEC-21: Keep partial sessions separate from immutable completed submissions. Count tracked starts on answer-save/final-submit; exclude preview and unknown historical starts from completion rate. Use tab-scoped session storage for resume identity, with serial partial saves.
- DEC-22: Store tightly capped PDF/PNG/JPEG attachments in SQLite. This avoids a second persistence service and makes response/file writes atomic. The 2 MB/file and three upload questions/form limits suit the demo; this is not a general-purpose media platform.
- DEC-23: Keep appearance/ending settings on versions and allow only forward equality-based branching. These limits preserve understandable validation and prevent cycles.
- DEC-24: Match the measured builder preview as a 1024 x 576 stage scaled to the available canvas using ResizeObserver. A computed 26px prompt can render near 20px; copying computed sizes without the ancestor scale was a fidelity error. Full preview reuses the respondent with desktop/tablet/mobile widths and disposable restart state.
- DEC-25: Add character limits and placeholders to the existing versioned question-settings JSON, with per-type validation and no schema migration. New forms get the observed neutral background explicitly; do not change historical theme fallbacks.
- DEC-26: Apply response search and workspace sorting on the server before counts/pagination. A matching-answer subquery avoids duplicated submissions; parameter binding and literal wildcard escaping preserve safe search behaviour. CSV remains a complete version export, clearly labelled separately from table search.
- DEC-27: Workspace totals are independent of search/pagination; completion figures use the existing tracked-session definition. Form performance does not invent views or duration. Paid/integration/AI surfaces remain explicit placeholders; no external service or dependency was added.
- DEC-28: Publication history reads existing immutable versions without rollback or draft undo. Creator appearance is available in the header and account menu (the user requested a visible shortcut). The picker mirrors the inspected catalog, while out-of-scope types remain labelled placeholders; visual similarity does not silently expand the database model.

When a material choice changes, mark the old entry superseded and record the replacement and reason. Do not rewrite history as though an earlier choice was never made.
