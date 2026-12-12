# Approved application architecture

Approved by the user's request to implement the proposed plan. Hosting and measured authenticated visual references remain verification gates.

## Product behaviour

Single shared demo creator/workspace, no login or visitor isolation. The user has now authorised the bounded bonus implementations: version-specific CSV, versioned theme/ending settings, forward-only choice rules, response-session/partial tracking, capped file uploads and creator dark mode. These are implemented and verified incrementally; consult PROGRESS for current completion.

One mutable draft per form; autosave does not affect public content. Publish validates an expected saved revision and atomically creates/reuses and activates its immutable definition. Published versions preserve question text/options/settings/order and historical answers. Public links stay stable. Existing respondents may finish their loaded historical version while the form is open. Unpublish closes all new loads/submissions without deleting history. Summaries are version-specific.

Duplicate the saved draft with fresh IDs and no history/responses. Confirmed deletion removes the form and associated data transactionally. Preview uses local contents and cannot store submissions.

## Boundaries and modules

Next.js serves the UI; browsers call FastAPI directly over JSON. FastAPI owns business operations and authoritative validation through synchronous SQLAlchemy and native SQLite. No Next.js business backend, Redis, queues, WebSockets or repository interfaces.

Backend: routers (HTTP), schemas (Pydantic), services (business operations/transactions), models (tables), validation (definition/answer rules), database/configuration (request-scoped sessions/settings). Top-level write services commit before success; helpers do not commit independently.

Frontend: thin App Router pages, workspace/builder/sharing/respondent/results features, shared UI/question controls, shared form types/defaults/validation and one native fetch client. Creator and public shells are independent. Routes: `/`, `/forms/[id]/edit`, `/forms/[id]/share`, `/forms/[id]/results`, `/f/[slug]`.

```mermaid
flowchart LR
  Browser[Creator or respondent browser] --> Next[Next.js pages and feature components]
  Next -->|JSON via native fetch| API[FastAPI routers and Pydantic schemas]
  API --> Services[Business services and validation]
  Services -->|SQLAlchemy session / explicit transaction| SQLite[(Native SQLite)]
```

Implemented entry points: `frontend/src/features/`, `frontend/src/lib/api.ts`, `backend/app/routers/`, `backend/app/services/`, and `backend/app/models/`. The README provides the interview-oriented edit/publish/respond/results walkthrough. Route identity keys reset local form state when navigating between different forms.

## Database

UUID string identities; browser-generated draft question/option IDs, server-generated form/version/submission IDs. Published/duplicated copies receive fresh IDs. UTC timestamps.

| Table | Principal fields and rules |
| --- | --- |
| forms | id, unique public_slug, created_at, updated_at |
| form_versions | id, form_id, kind, version_number, content_revision, title, config_json, is_active, created_at, published_at; partial indexes enforce one draft/one active publication; active implies published; published number/revision unique per form |
| questions | id, form_version_id, position, type, title, description, required, settings_json, rules_json; supported type and unique nonnegative position per version |
| question_options | id, question_id, position, label; unique nonnegative position per question |
| submissions | id, form_version_id, request_key, submitted_at; unique version/request_key |
| answers | submission_id, question_id, form_version_id, text_value, number_value, boolean_value, selected_option_id, file_value; primary key submission/question; exactly one value field present |
| attachments | submission_id, question_id, content; composite primary key and cascading FK to answer; binary bytes |
| response_sessions | id, form_version_id, answers_json, started_at, updated_at, completed_submission_id; published-version FK; nullable unique completion FK |

Composite foreign keys pair answer version with submission/question and selected option with question, with matching unique parent keys. Historical references restrict accidental definition deletion. Whole-form deletion explicitly removes responses before definitions. Enable foreign keys per connection. Short writes reserve the writer before eligibility/revision checks, with bounded lock wait. Use rollback journal initially. SQLite is outside Git and replaceable releases. Alembic owns migrations.

Bonus extension: `form_versions.config_json` stores validated theme/ending settings; `questions.rules_json` stores equality rules targeting a later question or the ending. Publication validates rules; copying remaps question/option references. Server answer validation computes the same forward-only path as the respondent. CSV exports one published version and uses its historical labels, all matching responses and formula-safe cells. No additional runtime dependencies.

`response_sessions` stores an opaque browser-session ID, pinned version, validated partial answer JSON, timestamps and optional completed-submission reference. A tracked start means an answer-save or final submission, not a page view. Completion rate uses only these tracked sessions; legacy seeded responses are not invented as starts. The client serialises partial saves and restores acknowledged valid answers on refresh in the same tab. Invalid/incomplete answers do not become completed rows. Completion clears the partial payload; late progress saves cannot reopen it.

`answers.file_value` stores upload metadata, counted by the exactly-one-value constraint. `attachments` holds bytes with a composite cascading FK to its answer. At most three upload questions per form, each accepting a single PDF/PNG/JPEG up to 2 MB with filename, extension, declared-type and signature checks. Files commit with the full response, download as attachments with no-sniff headers, and cascade on form deletion. Temporary partial-session payloads can contain encoded file data; completion clears it. SQLite remains the only persistent store.

Migration 0003 rebuilds the question/answer constraints without dropping data. Only the migration connection disables FK enforcement for the rebuild; it checks all foreign keys before returning to normal enforcement. A local pre-migration backup was created; fresh upgrade/downgrade and populated historical-answer upgrade checks pass. Downgrade refuses to remove file support while file questions exist.

## State, autosave and previews

TanStack Query owns server requests/cache. Builder reducer owns editable contents; local state owns menus/selection. Autosave hook owns one in-flight request and acknowledged revision. Respondent flow owns answers/navigation/errors/submission phase. Preview state is disposable.

Save the full ordered draft after about 600ms inactivity. Preserve IDs, reject foreign IDs, synchronise rows transactionally. Reorder through unused temporary positions before final positions. Incomplete prompts/options can be saved; publication requires complete definitions. Increment revisions for actual changes and reject outdated saves.

Refetches cannot overwrite dirty local state. Late acknowledgements cannot clear newer edits. Failed saves retain contents; after ambiguous failures, read back and recover matching sent contents or surface a conflict. Publish/duplicate/navigation flush saves first; failure stops the action. Publish temporarily prevents editing. Unload warning is best effort, not offline persistence.

The editor has its own query key and fetches fresh on entry; background metadata updates cannot replace mounted edits. Autosave compares canonical defaults and key order to the acknowledged definition. Workspace mutations refresh server metadata separately. Partial saves use a separate serial, debounced hook; their failure does not block final submission.

Full preview captures current editor contents and runs the respondent presentation with simulated submit. Mobile preview constrains viewport; verify a real narrow viewport separately.

## Contracts

Prefix `/api/v1`; configured frontend CORS origins, no credentials. Wire fields use snake_case. Public endpoints return definitions/receipts only.

| Methods | Path | Purpose |
| --- | --- | --- |
| GET, POST | /forms | Paginated list/search/sort, create |
| GET, PUT | /forms/{id}/draft | Retrieve/save full draft |
| PATCH, DELETE | /forms/{id} | Rename with revision, permanent deletion |
| POST | /forms/{id}/duplicate | Copy expected saved revision |
| POST | /forms/{id}/publish | Publish expected revision |
| POST | /forms/{id}/unpublish | Close public access |
| GET | /forms/{id}/versions | Published metadata/counts |
| GET | /public/forms/{slug} | Active definition |
| POST | /public/forms/{slug}/responses | Validate/store submission |
| POST | /public/forms/{slug}/sessions | Save valid partial answers against a pinned version/session |
| GET | /public/forms/{slug}/sessions/{session_id} | Load progress using opaque session ID |
| GET | /forms/{id}/responses | Paginated, optional version and answer-search filters |
| GET | /forms/{id}/responses/{submission_id} | Historical definition/answers |
| GET | /forms/{id}/summary | Specified version summary |
| GET | /forms/{id}/export.csv | Download all responses for a specified version |
| GET | /forms/{id}/activity | Tracked counts and paginated partial sessions, optional version filter |
| GET | /forms/{id}/partials/{session_id} | Historical definition and valid partial answers |
| GET | /forms/{id}/responses/{submission_id}/files/{question_id} | Download stored attachment |
| GET | /health | Service/database readiness |

Save: `{expected_revision,draft:{title,config,questions:[{id,type,title,description,required,settings,options:[{id,label}],rules:[{value,target}]}]}}`. Arrays determine positions. Config contains validated `theme` and `ending` objects; omitted config/rules use defaults. Rename includes expected_revision/title; publish/duplicate expected_revision. Submit: `{version_id,request_key,session_id?,answers:[{question_id,value}]}`. Partial save uses `{version_id,session_id,answers}`. Server derives types/rules from stored definitions. File values include `name`, `content_type` and base64 `data`; completed answer reads expose metadata, not bytes.

Draft response includes acknowledged revision, canonical draft and publication metadata. Publication returns version/public path. Lists use items/total/page/page_size. Version-filtered response lists include definition. Errors: `{error:{code,message,field_errors,current_revision?}}`, including question/field identifiers. Statuses: 201 create, 200 read/replay, 204 delete, 404 absent/unavailable, 409 revision/state/key conflict, 422 validation, 503 contention, generic 500 otherwise.

Creator refinements: `/forms?sort=updated|created|name` applies ordering before pagination, with an ID tie-breaker. Form summaries include nullable tracked `completion_rate`; lists also include unfiltered `workspace_total` and `total_response_count`. Response `search` (up to 200 characters) filters persisted text, historical option labels, numbers, yes/no and file metadata before counting/pagination. CSV remains a complete export of the selected version, independent of the on-screen search, as labelled in the UI.

Question settings additionally support `max_length` for short/long text (1-1000 / 1-10000), and `placeholder` up to 200 characters for text/email/number. Settings are validated by type, copied with publications and checked by both respondent controls and server submission validation. New forms explicitly use a neutral `#fafafa` background; existing stored themes and legacy defaults are preserved.

## Runtime and results flow

Edit -> reducer -> live preview -> autosave -> router/schema -> transaction -> revision acknowledgement. Publish -> flush -> check revision/readiness -> copy/reuse definition -> activate -> public path. Repeating publication for the same revision reuses its snapshot, including reactivation.

Public entry fetches fresh once and pins its definition. Answers keyed by question ID survive backwards navigation. Forward branch changes prune off-path answers; both client and server compute the path and validate its required questions only. Submit uses client validation, then stored server rules and one transaction. Same key/normalised answers returns its committed receipt even after closure; changed answers conflict. Ambiguous requests keep the key/payload frozen until resolved. Thank-you follows persistence only.

An opaque ID in tab-scoped session storage permits restoring acknowledged valid partial answers on refresh for the same published version. A new version starts a new session. Progress saves debounce for 650ms; refresh before acknowledgement may lose recent edits. Final submission atomically marks the session completed and clears its partial payload. Loading a completed session starts a fresh response. No offline or cross-device resume is promised.

Short/long text and email store text; finite number/rating numeric; yes/no boolean; single-choice/dropdown option ID; file uploads metadata plus attachment bytes. False/zero are valid; omitted optional questions have no row. Rating defaults to five and supports 3-10 steps. Long-text Enter is newline; Ctrl/Cmd+Enter advances. Ordinary Enter advances non-final questions; final keyboard submission requires Ctrl/Cmd+Enter. Arrows and visible choice-letter shortcuts respect controls/composition/modifiers. Selection may advance after feedback; final submission is explicit. Respect focus/reduced motion.

Results opens Form performance, followed by Response summary and Responses. The version filter initially selects the latest publication; All versions shows response metadata. Partial responses are a separate response-type view. Historical definitions drive the right-hand detail panel, its previous/next navigation within the loaded page, and summaries. Choice/boolean percentages use answered denominators, expose skipped counts; rating distribution/mean; numeric count/min/max/mean; empty means null. Page views and completion duration are not tracked or fabricated.

## Milestones and release gates

Approved docs -> infrastructure/schema -> short-text vertical journey -> all types/builder/runtime -> creator/results completion -> visual/edge-case polish, idempotent seed and deployment. Each milestone includes checks, explanations, documentation and descriptive commits.

Test constraints, all types, ordering, revisions/lost saves, history, retries, publication/unpublication races, duplication/deletion, preview isolation and persistence. Backend pytest/HTTPX, Playwright journeys, type/lint/build checks. No exact fidelity claim without measured references.

Keep compatible Node 22.18.0/Python 3.12.5; pin verified dependencies. Seed at least two published mixed-question forms/responses; never reseed at startup. Compare free hosting limits, ASGI support, native locking/storage, restart/redeployment persistence, cold starts and HTTPS before choosing Railway Free or alwaysdata. One backend instance initially. Local commits do not imply publishing/deployment.
