# Testing and engineering workflow

## Local checks

From `backend/` on Windows:

```powershell
.venv/Scripts/python.exe -m pytest
.venv/Scripts/python.exe -m ruff check .
.venv/Scripts/python.exe -m ruff format --check .
```

Use `.venv/bin/python` on Linux/macOS. From `frontend/`:

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run test:e2e
```

Verified locally on 2026-12-13: **57 backend tests and 24 browser journeys against a production frontend build**, plus TypeScript, ESLint, Prettier, Ruff and build checks. Coverage includes relational constraints/migrations, revisions/lost acknowledgements, publication/history, all question types, validation, retries, branching, sessions, files, seed idempotency, preview isolation, drag sorting, search, responsive controls and share-page height.

Release regression checks verify fresh visitors start light even with a dark OS preference, Results refresh displays a newly submitted answer, the custom version selector filters results, numeric summaries fit 320/390px screens, and Swagger renders with all third-party network requests blocked.

Browser tests use installed Chrome locally, Chromium in CI. They start servers when needed and reuse existing local servers otherwise. When starting their own backend they use `backend/data/e2e.db`; only their own test forms are deleted. For production verification, build and start the frontend before running the suite. Chrome viewport emulation is not real mobile/Safari testing.

The keyboard-reorder journey waits for accessible drag activation and collision/target announcements before dropping, then checks the persisted question IDs/order. This avoids sending arrow/drop keys before the asynchronous keyboard sensor is ready. The synchronised journey passed 10 consecutive runs using the CI-pinned Chromium engine, without retries or extended timeouts; the suite still contains 24 distinct journeys.

## Hosted verification

Hosted verification on **2026-12-13**: initial primary audit at `501f412`, refreshed primary and backup checks for application revision `e00cf13`.

| Check | Result |
| --- | --- |
| Full Vercel/Azure browser suite | 24/24 passed, including all six implemented bonuses |
| Full Vercel/Railway backup suite | 24/24 passed on 2026-12-13 at application revision `e00cf13` |
| Additional layout/network review | Workspace, builder, picker, preview, sharing, summary and respondent; no runtime exceptions, failed requests, HTTP 5xx or horizontal page overflow in checked states |
| Responsive review | Summary at 320, 390, 768 and 1382px; dark creator and mobile respondent inspected |
| Swagger | Rendered with third-party requests blocked; assets and OpenAPI served by the backend |
| API readiness/CORS | HTTPS health 200; allowed Vercel origin confirmed |
| Storage/update | Integrity check passed; pre-existing 3 forms, 14 responses and related-row counts retained across update/restart |
| Remote CI | [Run 49029029590](https://github.com/vanshambansal/Typeform-clone/actions/runs/49029029590) passed for `e00cf13` |

VM service/recovery settings and Caddy configuration were inspected. The owner separately verified VM reboot persistence; this audit restarted the API, without rebooting the VM. Test fixtures and the screenshot fixture were removed. Existing sample forms were not edited.

Backup audit: Railway health/OpenAPI/Swagger and exact backup-origin CORS pass; all 24 browser journeys pass, including every implemented bonus. The owner reports `/data` mounted with SQLite at `/data/typeform.db`. A synthetic form, publication, response/answer, attachment hash and completed session survived an owner-triggered restart. Cleanup restored the original 3-form/16-response totals and retained the original form IDs. A separate Railway redeploy persistence test has not been performed.

An additional Railway layout/network audit reviewed workspace, builder, picker, preview, sharing, summaries and the respondent at desktop/mobile sizes (320, 390, 768 and 1382px where applicable). No runtime exceptions, failed requests, HTTP 5xx or horizontal page overflow were observed in those states. Its own synthetic form was removed.

To run the same suite against the deployed services from PowerShell:

```powershell
$env:E2E_BASE_URL = 'https://typeform-clone-wine.vercel.app'
$env:E2E_API_BASE_URL = 'https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/api/v1'
npm run test:e2e
```

Run from `frontend/`. These overrides skip local server startup. Each mutating journey creates its own synthetic forms and removes only those forms afterwards; existing sample forms are not edited. Unset the variables or open a new terminal before returning to local testing. The suite deliberately tests network/save failures and retries; expected validation/conflict failures are not production outages.

Automated tests and viewport review do not prove every possible interaction, pixel identity, load capacity or cross-browser behaviour. Operational checks are in [deployment](DEPLOYMENT.md).

## Continuous integration

[`.github/workflows/verify.yml`](../.github/workflows/verify.yml) runs backend tests/Ruff, frontend type/lint/format/build and browser journeys on push/pull requests. It uses a separate CI database and read-only repository permissions. Remote results are available in [GitHub Actions](https://github.com/vanshambansal/Typeform-clone/actions/workflows/verify.yml). The runner is pinned to Ubuntu 24.04, which supplies the project's Python 3.12.5 build; this avoids changes when ubuntu-latest moves to a newer operating system.

Changes are committed as coherent features/fixes with related regression tests and documentation. Environment examples are tracked; runtime `.env`, SQLite data, dependencies, builds and raw browser artifacts are excluded. Selected synthetic screenshots are maintained deliberately in `docs/screenshots/`.

The current upstream Starlette HTTPX adapter emits a deprecation warning; tests pass. No tool upgrade was made merely to hide that warning.
