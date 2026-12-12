# API contracts

Base path: `/api/v1`. [Live interactive documentation](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs); locally: `http://127.0.0.1:8000/docs`. OpenAPI: `/openapi.json`. The shared demo has no creator authentication. `backend/app/routers/` is the owning implementation.

Swagger UI assets are served from `/static/docs/` on the backend itself, without a CDN or external schema validator. The pinned version, checksums and license notices are in [`backend/app/static/docs/`](../backend/app/static/docs/README.md). `/api/v1` alone has no handler and correctly returns 404; use `/api/v1/health` for readiness.

## Routes

| Method | Path | Contract |
| --- | --- | --- |
| GET / POST | `/forms` | Paginated search/sort / create with `{title}` |
| PATCH / DELETE | `/forms/{id}` | Rename with expected revision / confirmed permanent deletion |
| GET / PUT | `/forms/{id}/draft` | Read / replace saved draft with revision check |
| POST | `/forms/{id}/duplicate` | Copy expected revision into new form |
| POST | `/forms/{id}/publish` | Validate and publish expected revision |
| POST | `/forms/{id}/unpublish` | Close public response access |
| GET | `/forms/{id}/versions` | Historical publication metadata/counts |
| GET | `/public/forms/{slug}` | Active published definition |
| POST | `/public/forms/{slug}/responses` | Validate and persist pinned-version submission |
| POST / GET | `/public/forms/{slug}/sessions`, `/sessions/{session_id}` | Save/load valid partial answers |
| GET | `/forms/{id}/responses` | Response search, version filter and pagination |
| GET | `/forms/{id}/responses/{submission_id}` | Historical definition and typed answers |
| GET | `/forms/{id}/summary?version_id=...` | Version-specific aggregates |
| GET | `/forms/{id}/export.csv?version_id=...` | Complete version export with historical labels |
| GET | `/forms/{id}/activity` | Tracked counts and paginated partial sessions |
| GET | `/forms/{id}/partials/{session_id}` | Partial response detail |
| GET | `/forms/{id}/responses/{submission_id}/files/{question_id}` | Attachment download |
| GET | `/health` | API/database readiness |

Session GET's full path is `/public/forms/{slug}/sessions/{session_id}`. Forms accept `search`, `page`, `page_size`, `sort=updated|created|name`. Responses accept `version_id`, `search` (up to 200 characters), `page` and `page_size`. Filtering happens before count/pagination. CSV exports the whole selected version independently of table search.

## Representative writes

Draft save (IDs are UUIDs; arrays define positions):

```json
{
  "expected_revision": 1,
  "draft": {
    "title": "Product feedback",
    "questions": [{
      "id": "<question-uuid>", "type": "short_text", "title": "What should we improve?",
      "description": "", "required": true, "settings": {}, "options": [], "rules": []
    }]
  }
}
```

Drafts may also contain validated `config.theme` and `config.ending`. Question settings support rating `steps`, text `max_length`, and applicable `placeholder`; branching rules contain `{value,target}`. Publish/duplicate use `{expected_revision}`; rename also includes `title`.

Submission: `{version_id, request_key, session_id?, answers:[{question_id,value}]}`. Partial save: `{version_id,session_id,answers}`. Values are strings, finite numbers, booleans, option UUIDs or upload `{name,content_type,data}` (base64). The server derives allowed types/path from the stored version. File reads return metadata; bytes use the download route.

## Responses and errors

Draft reads include `form`, `draft`, `revision`. Lists use `items,total,page,page_size`; form lists also include global totals and nullable tracked completion. Version-filtered response lists include their definition.

Errors use `{error:{code,message,field_errors,current_revision?}}`; field errors identify the field/question where applicable. Creation/new publication: 201; reads and idempotent replays: 200; deletion: 204; unavailable: 404; revision/state/retry conflict: 409; invalid data: 422; database contention: 503. Unexpected errors return a generic 500 without stack traces.
