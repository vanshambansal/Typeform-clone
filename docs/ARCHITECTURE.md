# Architecture discussion record

**Status: pending approval.** This file is a discussion boundary and future home for approved design, not an HLD or implementation specification.

## Established constraints

- Next.js/TypeScript frontend, FastAPI/Python backend and native SQLite are agreed; see [technology decisions](DECISIONS.md).
- The assignment requires eventual `frontend/` and `backend/` directories. Their contents and module boundaries are undecided.
- The public respondent journey must work without login; creator authentication may be simplified.
- Required definitions and submissions persist. Hosting must be completely free and retain native SQLite data.
- The UI, business behaviour, validation, API communication and persistence need clear responsibilities without unnecessary abstractions.

These constraints do not decide network topology, request routing, deployment layout or data representation.

## Discussions to resolve before implementation

| Topic | Questions requiring agreement |
| --- | --- |
| HLD and deployment | Application boundaries, request paths, local/deployed origins and suitable free hosting |
| Database design | Entities, relationships, identifiers, ordering, question options/settings, answer representation, constraints, deletion and migration behaviour |
| Publishing | Meaning of draft/published; explicit saving versus autosave; publish validation; effect of later edits; stable links; unpublishing during a response; compatibility with historical answers |
| API contracts | Resources, payloads, response/error conventions, validation ownership, status codes and duplicate-submit/retry behaviour |
| Frontend structure | Routes, components, feature boundaries, rendering/client boundaries, preview reuse and API adapter responsibilities |
| State management | Ownership of builder edits, server data, preview/respondent answers, save status, cache invalidation and any need for shared state |
| Backend structure | Route, validation, business behaviour and database responsibilities; transaction boundaries and SQLite connection behaviour |
| End-to-end flow | Trace creation, editing, preview, saving, publication, public retrieval, validation, submission and results back to persistence |
| Scope details | Creator identity simplification, question-specific configuration, summary calculations and any selected bonuses |

No tables, endpoint paths, publication snapshot/version model, save protocol, folder tree or state-store design is approved in this document.

## Recording an approved design

After discussion, add the agreed HLD, schema, contract overview, module responsibilities and code flows here. Record significant reasoning and alternatives in [DECISIONS](DECISIONS.md), and reflect scope implications in [REQUIREMENTS](REQUIREMENTS.md). Mark unresolved alternatives explicitly rather than mixing them into the approved design.
