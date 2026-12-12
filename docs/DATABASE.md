# Database design

Native SQLite contains eight tables. Alembic migrations in `backend/migrations/` are the schema history; the application never recreates or seeds the database at startup.

```mermaid
erDiagram
    forms ||--o{ form_versions : contains
    form_versions ||--o{ questions : defines
    questions ||--o{ question_options : offers
    form_versions ||--o{ submissions : receives
    submissions ||--o{ answers : contains
    questions ||--o{ answers : identifies
    question_options o|--o{ answers : selects
    answers ||--o| attachments : stores
    form_versions ||--o{ response_sessions : tracks
    submissions o|--o| response_sessions : completes
```

| Table | Main fields and purpose |
| --- | --- |
| `forms` | ID, stable public slug, creation/update timestamps |
| `form_versions` | Form FK, draft/published kind, content revision, publication number, active flag, title, theme/ending JSON |
| `questions` | Version FK, position, type, title, description, required, validated settings and branch rules |
| `question_options` | Question FK, ordered choice labels |
| `submissions` | Published-version FK, retry key, submission timestamp |
| `answers` | Submission/question composite PK, version, exactly one text/number/boolean/option/file value |
| `attachments` | Composite answer FK/PK and file bytes |
| `response_sessions` | Opaque ID, pinned version, valid partial answers, timestamps, optional unique completed submission |

## Integrity rules

The diagram shows database cardinalities. The create-form service inserts a draft with each new form, but SQL does not require every form to have a version row; hence the zero-to-many relationship. A response session references a version, and an answer has at most one attachment through its composite primary key.

- Partial unique indexes enforce one draft and at most one active publication per form; one publication exists per saved revision. Published version numbers are unique within a form.
- Unique nonnegative positions preserve question/choice order. Supported question types and lifecycle states have database checks.
- Composite foreign keys bind answers to the submission's version and the selected option's question. An answer cannot accidentally reference a different publication.
- Exactly one typed value is present per answer. Zero and false are valid answers; skipped optional questions have no row.
- A version/retry-key unique constraint prevents duplicate submissions. Identical retries return the prior receipt; changed payloads conflict.
- Attachments and completed answers commit together. Deleting a form deliberately removes its response data before definitions; unpublishing preserves everything.

Settings/rules JSON represents small validated per-question variations, not a second unstructured copy of the whole relational schema. Theme/ending config belongs to its version, so historical appearance remains stable.

Tracked starts come from a valid partial save or final submission, not page views. Completing a session clears its partial payload; late saves cannot reopen it. Historical submissions without sessions do not inflate the completion denominator.

The explicit seed command creates two published mixed-question forms and 13 responses, skipping existing fixture IDs. Keep the database outside replaceable releases and back it up before migration; see [deployment](DEPLOYMENT.md).
