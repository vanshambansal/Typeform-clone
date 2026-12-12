# Typeform clone

A full-stack assignment recreating Typeform's creator-to-response journey with Next.js/TypeScript, FastAPI and native SQLite. Original application code; customised shadcn/Radix controls and reference-informed layouts.

**Local implementation is functional and verified.** Public GitHub and deployed demo links are pending; no hosted deployment or exact pixel match is claimed.

## Features

- Shared creator workspace with search, server-side sorting, actual response/completion counts, remembered list/grid views, create, rename, duplicate and confirmed deletion.
- Nine question types: short/long text, email, number, multiple choice, dropdown, yes/no, rating and file upload. Required/help text, character limits, custom placeholders, inline editing, duplication and pointer/keyboard question/choice drag reordering.
- Serialised autosave with revision checks, failure recovery and retained local edits; scaled live canvas, resizable outline panels and disposable full-screen desktop/tablet/mobile preview.
- Explicit publication, immutable versions, stable share links and closing/reopening without losing responses.
- Full-screen animated respondent flow with keyboard navigation, backwards answer preservation, progress, client/server validation and retry-safe submission.
- Searchable response tables with resizable columns, right-side historical details with previous/next navigation, publication history and version-specific choice/rating/numeric summaries.
- All six assignment bonuses: forward-only choice branching, versioned colors/fonts/background, version-specific CSV export, partial responses and tracked completion rate, capped file attachments, and persistent creator dark mode.
- Custom thank-you screens, valid-answer resume after refresh in the same tab, and remembered workspace list/grid preference.
- Explicit, idempotent seed: two published mixed-question forms with 13 sample responses.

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

## Configuration and persistence

Defaults work locally. Optional examples: [backend/.env.example](backend/.env.example), [frontend/.env.example](frontend/.env.example). Copy an example to `.env` in the corresponding directory if overriding values.

| Setting | Behaviour |
| --- | --- |
| `DATABASE_PATH` | Native SQLite file; default `backend/data/typeform.db`. Relative paths resolve against `backend/`. |
| `CORS_ORIGINS` | Comma-separated frontend origins, no credentials; local defaults include localhost and 127.0.0.1:3000. |
| `NEXT_PUBLIC_API_BASE_URL` | Browser-accessible API base including `/api/v1`; defaults to http://127.0.0.1:8000/api/v1. Set before a frontend production build. |

Run migrations explicitly before serving. Database files and virtual environments are ignored by Git. Stop the backend before copying the database for a simple consistent backup. Keep the deployed database outside replaceable releases on persistent storage; one backend instance initially. Hosting selection and restart/redeployment persistence tests remain pending.

## Structure and code flow

```text
frontend/src/app/          Thin route pages and separate creator/public layouts
frontend/src/features/     workspace, builder, sharing, respondent, results
frontend/src/components/   Shared question presentation and customised UI controls
frontend/src/lib/          Fetch client, TypeScript contracts/defaults/validation
backend/app/routers/       HTTP endpoints and request dependencies
backend/app/schemas/       Pydantic request validation
backend/app/services/      Business rules and transaction boundaries
backend/app/models/        Relational definitions and database constraints
backend/app/validation/    Publication and authoritative answer rules
backend/migrations/       Explicit Alembic schema history
backend/scripts/          Opt-in sample data
```

The browser calls FastAPI directly; Next.js has no duplicate business API. For a Node developer, routers play the role of Express route handlers, schemas validate incoming JSON, services perform use cases, and SQLAlchemy sessions handle database work. Synchronous FastAPI handlers suit the synchronous database driver.

Follow these paths to understand the implementation:

1. **Edit:** `builder.tsx` -> reducer -> `use-autosave.ts` -> `lib/api.ts` -> forms router/service -> draft rows/revision. Later acknowledgements cannot replace newer local edits. Editor re-entry fetches fresh data without replacing mounted edits.
2. **Publish:** flush saves -> expected revision + readiness checks -> fresh immutable question/option copies, theme/ending and remapped rules -> activate version -> stable public URL.
3. **Answer:** `public-form.tsx` pins its fetched definition -> `form-runner.tsx` + `use-respondent-flow.ts` preserve answers and compute branches -> server validates stored rules -> one submission/attachment transaction. Retry keys recover committed receipts. `use-progress-save.ts` separately saves valid partial answers to an opaque session.
4. **Results:** version filter/search -> results API -> historical definition/typed answers -> table, detail, summaries and CSV. Activity endpoints provide tracked completion counts and partial details. Draft changes do not rewrite history. Views and duration are not tracked and are shown as unavailable.

UI refinements have focused modules: `question-options.tsx` handles choice sorting, `outline-divider.tsx` handles panel resizing, `theme-panel.tsx` edits form appearance, and `publication-history.tsx` reads snapshots. `use-creator-appearance.ts` owns the creator preference, toggled from the header icon or Account menu. These reuse the existing API, reducer and autosave rather than introducing additional stores or services.

Eight tables: `forms` -> `form_versions` -> `questions` -> `question_options`; published versions -> `submissions` -> `answers` -> `attachments`, plus `response_sessions` for partial progress. Partial unique indexes enforce one draft/active publication. Composite foreign keys prevent answers or choices from belonging to the wrong version/question. Exactly one typed answer value is stored. See [full schema, contracts and flows](docs/ARCHITECTURE.md).

API prefix `/api/v1`: form CRUD/search; draft GET/PUT; duplicate/publish/unpublish; published versions; public definition/submission/progress; paginated results/detail/summary/partials; activity counts; CSV and attachment downloads. Writes use expected revisions where applicable. Errors use `{error:{code,message,field_errors,current_revision?}}`. The interactive API docs show request schemas; the architecture document specifies response envelopes.

## Verification

From `backend/` (Windows interpreter paths below; use `.venv/bin/python` elsewhere):

```powershell
.venv/Scripts/python.exe -m pytest
.venv/Scripts/python.exe -m ruff check .
.venv/Scripts/python.exe -m ruff format --check .
```

From `frontend/`:

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run test:e2e
```

Browser tests use installed Google Chrome locally. They start local servers when needed, use an isolated `backend/data/e2e.db` when starting their own backend, and reuse already-running servers otherwise. Only test-created forms are deleted. CI uses Playwright Chromium. The [GitHub workflow](.github/workflows/verify.yml) installs it and runs these checks; remote CI has not run yet.

Verified: **56 backend tests**, **21 production-browser journeys**, type/lint/format and production build. Tests cover constraints and populated migrations, all types, invalid submissions, history, closing/reopening, concurrent revisions/retries, duplication/deletion, summaries, seed idempotency, autosave recovery, preview isolation, pointer/keyboard question and choice reordering, mobile navigation, branches, themes/endings, CSV, partial resume/completion, file download, preferences, text settings, response search, resizing and device preview/restart. See [current handoff](docs/PROGRESS.md) for exact limitations. Starlette currently emits a deprecation warning for its HTTPX test adapter; tests pass.

## Assumptions and deliberate limits

- The approved creator is one shared demo workspace without login or data isolation. Everyone can edit/delete forms and view results; use synthetic demonstration data.
- Old respondents may finish their loaded published version while the form remains open. Closing blocks fresh loads/new submissions, while a retry can retrieve an already-committed receipt.
- Autosave protection lasts while the editor is mounted. In-app navigation flushes first; browser unload warnings are best effort. No offline drafts.
- Partial resume restores acknowledged valid answers in the same tab/browser session. Invalid/incomplete fields and edits made before the debounce/save completes are not guaranteed to survive refresh. There is no cross-device resume or offline queue.
- A tracked start is a partial-answer save or final submission, not a page view. Completion rate excludes legacy responses without tracked sessions. Preview creates neither sessions nor responses.
- Branching supports equality rules on yes/no, multiple choice and dropdown, jumping forward or to the ending. Publication rejects broken/backward targets; moving a target may require adjusting its rule.
- Uploads accept one PDF/PNG/JPEG per question, 2 MB each, with at most three upload questions per form. Bytes persist in SQLite; downloads are attachments. Signature checks are basic type checks, not malware scanning. There is no object-storage service.
- Themes use validated colors, three font choices and solid backgrounds. Integrations, collaboration, payments, multi-workspaces and embed widgets remain explicit Coming Soon controls outside the required scope.
- Workspace, builder, theme/preview, sharing and empty results were directly inspected; populated results use official Help Centre images. Exact motion timing and every original question state remain unmeasured. Creator dark mode is our bounded enhancement. See [visual evidence](docs/DESIGN_SYSTEM.md); exact pixel identity is not claimed. The original compound Contact Info/Phone screens in the user references are outside the eight required question types.

## Documentation and attribution

[Requirements](docs/REQUIREMENTS.md) | [Architecture](docs/ARCHITECTURE.md) | [Design system](docs/DESIGN_SYSTEM.md) | [Decisions](docs/DECISIONS.md) | [Progress](docs/PROGRESS.md) | [Agent instructions](AGENTS.md).

Inter is distributed under its [SIL Open Font License](frontend/public/fonts/OFL.txt), sourced from the [Google Fonts Inter directory](https://github.com/google/fonts/tree/main/ofl/inter). UI primitives/components originate from the [shadcn/ui](https://github.com/shadcn-ui/ui) and [Radix](https://github.com/radix-ui/primitives) projects (MIT); icons use [Lucide](https://github.com/lucide-icons/lucide) (ISC). Brand SVG artwork in `frontend/public/brand/` and the derived favicon reference the [official Typeform homepage](https://www.typeform.com/), inspected 2026-12-12, for this educational assignment. Typeform owns its brand; no open-source license for that artwork is asserted. This clone is not affiliated with Typeform.
