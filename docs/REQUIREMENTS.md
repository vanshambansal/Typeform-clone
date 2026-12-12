# Requirements and evaluation

## Source and interpretation

Primary source: the user-provided four-page `Assignment Typeform Clone.pdf`, rechecked on 2026-12-12. The supplied local source is `C:\Users\vansh\Downloads\Assignment Typeform Clone.pdf`; it is not copied into this repository. This document preserves its requirements for future sessions.

The brief requires the look and feel of Typeform, not a generic form builder. It explicitly identifies the builder and animated respondent flow as the hardest and most important pieces. The evaluation table provides no numerical weights. AI assistance is encouraged, but the developer must understand every submitted line and explain implementation choices. Copying an existing repository is disqualifying.

Status: required application features and six bounded bonuses implemented and tested locally; measured visual corrections reviewed. Hosting/public repository delivery and comprehensive pixel/motion parity remain pending. Track verification in PROGRESS. Requirement IDs are project tracking aids, not IDs from the assignment.

## Assignment-required scope

| ID | Requirement and acceptance criterion | PDF page |
| --- | --- | --- |
| REQ-01 | Use Next.js with TypeScript, a Python FastAPI/Django backend and SQLite with an original schema. FastAPI is our approved framework choice. | 1 |
| REQ-02 | Create a form with a title and ordered questions. Add, edit, delete and drag-reorder questions; preserve their definitions and order. | 1-2 |
| REQ-03 | Support short text, long text, multiple choice, dropdown, email, number, yes/no and rating. Each question supports required and description/help settings. | 1 |
| REQ-04 | Provide live preview so a creator can inspect the form experience while building it. Local canvas plus disposable desktop/mobile respondent preview; no stored preview responses. | 1 |
| REQ-05 | List creator forms with draft/published status and response count. Create, rename, duplicate and delete forms; persist definitions. | 2 |
| REQ-06 | Publish/unpublish forms and provide a working shareable public link. Filling a published form requires no login. Immutable publications and explicit draft/publish behaviour are approved. | 1-2 |
| REQ-07 | Show one question at a time, full-screen, with smooth transitions, Enter/arrow navigation and progress indication. Exact key behaviour must respect question controls. | 2 |
| REQ-08 | Apply client and server validation, including required answers, email format and numeric values. A valid submission persists and shows a thank-you screen. | 2 |
| REQ-09 | Show per-form submissions in a table/list, allow full individual-response inspection and provide basic per-question summaries, such as choice counts. Persist responses. | 2 |
| REQ-10 | Reproduce Typeform's focused builder/respondent experience, modals, inline editing and notifications/toasts. Include theme and thank-you settings placeholders. | 1-2 |
| REQ-11 | Seed a couple of published forms with mixed question types and existing responses so the demo is immediately usable. | 3 |
| REQ-12 | Deliver original code in a public GitHub repository with `frontend/` and `backend/`, plus a working hosted demo; submit both links. | 3 |
| REQ-13 | README includes setup, stack, architecture overview, database schema, API overview and assumptions. Summaries can link to detailed project docs. | 3 |

Persistence acceptance includes retaining required data across normal application restarts; deployment verification must also check storage across redeployments.

## Permitted simplifications

The assignment allows Coming Soon placeholders for advanced branching, integrations/webhooks, team collaboration/sharing, payment questions and file-upload questions. Public form sharing in REQ-06 is still required.

The user selected a shared default creator/implicit workspace without login or visitor isolation. Search, question duplication and desktop/mobile preview are included enhancements. No authentication provider is needed.

## Optional bonuses: implemented bounded scope

All four PDF pages were rechecked during the follow-up audit. The user subsequently authorised all six bonuses with understandable implementation taking priority over complex additions. The following scopes are implemented locally; PROGRESS records verification and delivery gates.

| Bonus from PDF | Implemented behaviour | Deliberate limit |
| --- | --- | --- |
| Logic jumps / conditional branching | Builder rules, respondent backtracking/path pruning, authoritative server path validation and remapping on publish/duplicate | Equality on yes/no, multiple choice or dropdown; forward target or ending only |
| Custom themes: colors, fonts, background | Design presets and individual colors, font choice, versioned preview/public appearance | Three fonts and solid background; no arbitrary CSS or image uploads |
| Export responses as CSV | Version-specific complete export using historical labels, quoting, UTF-8 BOM and formula-safe text | Select one published version; no third-party export dependency |
| Partial-response tracking / completion rate | Separate sessions, partial list/detail, valid-answer same-tab resume, deduplicated completion | Tracked start = partial save or final submission; no invented page-view or legacy starts, cross-device/offline resume |
| File-upload question | Validated files persist with submissions in SQLite and download from results | PDF/PNG/JPEG, 2 MB/file, at most three upload questions/form; no object-storage service |
| Dark mode | Creator workspace, builder, dialogs, sharing and results use persistent light/dark appearance | Public forms use their own published theme |

Thank-you title/message settings and remembered workspace display are included enhancements. The assignment's required theme/thank-you placeholders have been exceeded by functional settings. Integrations, collaboration, payments, embed widgets and additional workspace management remain explicit Coming Soon controls; they are not additional assignment bonuses.

Additional bounded refinements: whole-card and choice drag sorting with keyboard alternatives, resizable Pages/Endings and results columns, server-side workspace sorting and response search, versioned text limits/placeholders, read-only publication history, full-screen device preview/restart and previous/next response detail. They reuse existing data and services. Compound Contact Info/Phone, paid AI, saved theme libraries and production analytics are not added to assignment scope just because they appear in reference screenshots.

## User-approved project constraints

- Work incrementally with readable, modular code the developer can explain and modify.
- Prefer customised shadcn/ui, suitable Radix primitives and custom Typeform components, styled with Tailwind; use Sonner for notifications.
- Keep compatible Node/Python versions and avoid unnecessary dependencies, upgrades and tooling.
- Use completely free hosting with persistent native SQLite. Verify Railway Free and alwaysdata before choosing; paid hosting and database substitution are not approved.
- Architecture, schema, publication behaviour, API contracts, state ownership and code flow were discussed and approved before implementation; material deviations require discussion.

## Evaluation checklist

| Criterion from the brief | Evidence to prepare |
| --- | --- |
| Functionality | Verified creator-to-response-to-results journey and required edge cases |
| UI/UX | Reference-based visual comparisons and interaction checks |
| Database design | Explainable schema, relationships and persistence behaviour |
| Backend/API design | Consistent contracts, validation and error handling |
| Code quality | Readable implementation and appropriate checks |
| Code modularity | Clear responsibilities and meaningful reuse |
| Code understanding | Developer walkthroughs and ability to modify features independently |

Estimated effort is approximately 24 hours, not a fixed deadline. The actual submission deadline was communicated outside the PDF and is not recorded here.

### Internal evaluator estimate, 2026-12-12

These are subjective engineering estimates using our own weights, not an official rubric, AI-evaluator result or predicted mark. The before column retrospectively assesses the interface the user rejected. UI receives the largest weight because the brief emphasises visual fidelity. Interview understanding requires a developer walkthrough and is not scored here.

| Area | Maximum | Before visual correction | Current local estimate |
| --- | ---: | ---: | ---: |
| Functionality and bonuses | 25 | 24 | 24 |
| Visual identity and interaction quality | 40 | 18 | 31 |
| Database integrity | 10 | 9 | 9 |
| Backend/API | 10 | 9 | 9 |
| Readability and modularity | 10 | 8 | 9 |
| Public repository and hosted delivery | 5 | 0 | 0 |
| Total | 100 | 68 | 82 |

Highest-value remaining work: independent developer walkthrough, reference checks for additional original question/validation/scroll states, and the explicitly deferred hosted/public delivery with persistent-storage verification. Current deductions reflect incomplete exact visual/motion evidence, limited cross-browser testing and undelivered hosting; passing local tests does not guarantee external evaluation results.
