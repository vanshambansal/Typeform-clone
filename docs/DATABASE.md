# Database design

Native SQLite contains eight tables. Alembic migrations in `backend/migrations/` are the schema history; the application never recreates or seeds the database at startup.

[![Complete SQLite schema with columns, keys, constraints, indexes and relationship mappings](diagrams/database-schema.svg)](diagrams/database-schema.svg)

[Open the full-size vector image](diagrams/database-schema.svg) and zoom to read the complete schema. It contains all **48 columns, 10 foreign keys, 11 CHECK constraints and 13 explicit indexes**, including three partial unique indexes.

Each table shows declared types, nullability, primary keys, unique constraints, SQL defaults and exact CHECK/index definitions. The relationship register identifies complete foreign-key column tuples, cardinalities and `ON DELETE` policies, including composite and optional relationships. `PK` means primary key, `FK` marks a foreign-key participant, and `UQ` marks single-column uniqueness; composite uniqueness is listed below the fields. Implicit SQLite PK/UNIQUE indexes are represented by their constraints, rather than counted as explicit indexes.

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

## Maintaining the diagram

[The generator](diagrams/generate_schema.py) uses the existing backend dependencies to migrate a new temporary SQLite database and inspect its schema. It never reads the application database or includes user data. Alembic's `alembic_version` bookkeeping table is omitted from the image.

From the repository root, after installing backend development dependencies:

```powershell
# Windows PowerShell
backend/.venv/Scripts/python.exe docs/diagrams/generate_schema.py
```

```sh
# Linux / macOS
backend/.venv/bin/python docs/diagrams/generate_schema.py
```

Regenerate after schema changes and review the layout if fields or tables change. The SVG is self-contained, scalable and uses no external assets. SQLite does not enforce `VARCHAR(n)` length limits; Python validation enforces these and other application limits. UUIDs, timestamps and most defaults are supplied by Python; the diagram labels database defaults only. Published-content immutability is enforced by services, while the active-publication flag can change.
