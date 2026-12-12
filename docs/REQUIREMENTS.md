# Requirements and evaluation

## Source and interpretation

Primary source: the user-provided four-page `Assignment Typeform Clone.pdf`, rechecked on 2026-12-12. The supplied local source is `C:\Users\vansh\Downloads\Assignment Typeform Clone.pdf`; it is not copied into this repository. This document preserves its requirements for future sessions.

The brief requires the look and feel of Typeform, not a generic form builder. It explicitly identifies the builder and animated respondent flow as the hardest and most important pieces. The evaluation table provides no numerical weights. AI assistance is encouraged, but the developer must understand every submitted line and explain implementation choices. Copying an existing repository is disqualifying.

Status: required application features implemented locally; hosting/public repository delivery and final comparative visual review remain pending. Track verification in PROGRESS. Requirement IDs are project tracking aids, not IDs from the assignment.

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

## Optional bonuses: complete audit, implementation pending

All four PDF pages were rechecked during the follow-up audit. The user wants every bonus accounted for, with understandable implementation taking priority over complex additions. None of the six bonuses below is implemented. Recommendations are proposals, not approved architectural changes or completed work.

| Bonus from PDF | Current status | Recommended bounded scope / complexity |
| --- | --- | --- |
| Logic jumps / conditional branching | Logic control is a placeholder | Moderate/high: forward-only rules for yes/no or single-choice; server recomputes the visited path, validates required questions on that path, and rejects broken targets. Discuss before implementation. |
| Custom themes: colors, fonts, background | Design control is a placeholder | Moderate: a few validated colors, a small font allowlist and solid background; snapshot settings per published version. Avoid a separate theme-management platform or arbitrary CSS. |
| Export responses as CSV | Export control is a placeholder | Low: version-specific export of all matching submissions, historical labels, correct CSV quoting and spreadsheet formula protection. No extra chart/export dependency. |
| Partial-response tracking / completion rate | Only completed submissions stored | Moderate/high: reliable started/completed session tracking needs explicit definitions, deduplication and storage changes. Completion rate alone must not be inferred from submitted responses. |
| File-upload question | Picker placeholder | High relative to scope: persistent files, validation, download handling and hosting/storage limits. Keep explicitly deferred unless justified after core polish. |
| Dark mode | Not implemented | Moderate for the full creator application. A dark respondent theme alone should not be reported as full-application dark mode. |

Priority proposal: correctness fixes and visual fidelity, then CSV, then bounded themes/thank-you customisation. Decide the remaining bonuses individually; deferred items remain visibly incomplete.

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
