# Architecture

## System boundary

```mermaid
flowchart LR
    Creator[Creator browser] --> Web[Next.js UI]
    Respondent[Respondent browser] --> Web
    Web -->|JSON over HTTP| API[FastAPI routers and Pydantic schemas]
    API --> Services[Services and answer validation]
    Services --> ORM[SQLAlchemy transactions]
    ORM --> DB[(SQLite definitions, answers and files)]
```

The diagram shows logical responsibilities; the browser calls FastAPI directly rather than proxying business operations through a second Next.js API. Preview uses the same respondent presentation with disposable state and never submits or creates tracking sessions.

## Responsibilities and entry points

| Responsibility | Source |
| --- | --- |
| Routes/layouts | `frontend/src/app/` |
| Workspace and form CRUD | `frontend/src/features/workspace/` |
| Draft state, serial autosave, inline builder | `frontend/src/features/builder/` |
| Public answers, branching, keyboard and progress saves | `frontend/src/features/respondent/` |
| Sharing and results | `frontend/src/features/sharing/`, `results/` |
| HTTP client and shared contracts | `frontend/src/lib/api.ts`, `forms.ts` |
| Request parsing and HTTP errors | `backend/app/routers/`, `schemas/`, `errors.py` |
| Use cases and transaction boundaries | `backend/app/services/` |
| Database definitions and authoritative validation | `backend/app/models/`, `validation/` |

TanStack Query owns server reads/cache invalidation. A reducer owns the mounted editor's draft; serial save acknowledgements cannot overwrite newer edits. Respondent state is separate from editor state. Appearance/display preferences use browser storage, not extra database tables.

## Publication and response flow

```mermaid
sequenceDiagram
    participant C as Creator
    participant A as API/services
    participant D as SQLite
    participant R as Respondent
    C->>A: Save draft with expected revision
    A->>D: Check revision and write draft atomically
    A-->>C: Acknowledged revision
    C->>A: Publish saved revision
    A->>D: Validate and copy immutable definition
    R->>A: Load public form
    A-->>R: Active version and question IDs
    R->>A: Submit pinned version, answers and retry key
    A->>D: Validate path, save response/files and complete session
    A-->>R: Receipt / same receipt on identical retry
```

Publishing copies question/choice IDs and remaps branch targets. Existing respondents may finish their pinned older version while the form remains open. Changed draft questions never rewrite old answers. Closing blocks fresh loads/new submissions; a retry can still retrieve an already committed receipt. Duplication makes a new draft with new IDs and no responses.

Synchronous FastAPI handlers match the synchronous SQLite driver. Reads use explicit transactions; writes reserve the writer with `BEGIN IMMEDIATE`, use bounded waiting and roll back on failure. This suits a small single-backend assignment deployment without adding a queue or distributed database.

[Database details](DATABASE.md) | [API contracts](API.md) | [Deployment](DEPLOYMENT.md)
