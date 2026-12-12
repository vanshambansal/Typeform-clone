# Deployment and operations

| Service | Deployment |
| --- | --- |
| Frontend | [Vercel application](https://typeform-clone-wine.vercel.app/) |
| API | [Azure HTTPS backend](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/api/v1/health) |
| API documentation | [Self-hosted Swagger UI](https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/docs) |
| Backup frontend | [Vercel backup application](https://typeform-clone-xm1k.vercel.app/) |
| Backup API | [Railway backend](https://typeform-clone-production-2e6661a1.up.railway.app/api/v1/health) |
| Backup API documentation | [Railway Swagger UI](https://typeform-clone-production-2e6661a1.up.railway.app/docs) |

The frontend calls the API directly. On the VM, Caddy terminates HTTPS and proxies to `127.0.0.1:8000`. `typeform.service` runs Uvicorn as `azureuser`; systemd enables startup at boot and restarts failures after five seconds. SQLite and attachment bytes are outside the Git checkout. Keep one backend instance for this assignment.

## Railway backup

The backup Vercel frontend calls `https://typeform-clone-production-2e6661a1.up.railway.app/api/v1`. That API permits the backup frontend origin through CORS. HTTPS readiness, OpenAPI, self-hosted Swagger and all 24 browser journeys were verified on 2026-12-13.

The owner reports an attached volume mounted at `/data` and `DATABASE_PATH=/data/typeform.db`, which places SQLite inside the volume. After an owner-triggered restart, a controlled check confirmed the synthetic form, publication, response/answer, attachment SHA-256 and completed session survived. The fixture was removed afterwards; the original 3 forms and 16 responses remained. A separate Railway redeploy persistence test has not been performed. Do not infer persistence from health alone. Apply migrations after the volume is mounted; do not recreate or seed the database on ordinary updates.

Primary and backup have separate SQLite files. Responses/public links are specific to each environment and are not automatically synchronised. Keep the two deployments at the same application revision. Both Vercel projects reported successful deployments for application commit `e00cf13` in this repository.

## Configuration

| Variable | Service | Value/purpose |
| --- | --- | --- |
| `DATABASE_PATH` | Backend | `/home/azureuser/typeform-data/typeform.db` |
| `CORS_ORIGINS` | Backend | Include `https://typeform-clone-wine.vercel.app` as an exact allowed origin |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend build | `https://vansham-typeform-api.indiasouthcentral.cloudapp.azure.com/api/v1` |

The backend loads `/home/azureuser/Typeform-clone/backend/.env`; systemd also uses it as an environment file. Runtime environment variables take precedence. Configure the frontend variable in Vercel before building; changing it requires another build. Public frontend values are not secrets.

Tracked `.env.example` files are templates, not active configuration. Local overrides belong in ignored `backend/.env` and `frontend/.env.local`. No application API key is needed. Never commit runtime files, private keys, SQLite files or backups.

## Safe backend update

The following paths match the current VM. Connect using your configured SSH identity; keys stay outside the repository. First check the working tree and record the current revision:

```sh
cd /home/azureuser/Typeform-clone
git status --short
git rev-parse HEAD
git fetch origin
```

If the working tree is not clean, investigate before continuing. Select a reviewed commit with passing CI. Keep the old revision for rollback. Back up the live database **before** changing code or running migrations:

```sh
backend/.venv/bin/python - <<'PY'
from datetime import datetime, timezone
from pathlib import Path
import sqlite3

source = Path('/home/azureuser/typeform-data/typeform.db')
directory = Path('/home/azureuser/typeform-backups')
directory.mkdir(parents=True, exist_ok=True)
backup = directory / ('typeform-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '.db')
with sqlite3.connect(source.as_uri() + '?mode=ro', uri=True) as live:
    with sqlite3.connect(backup) as saved:
        live.backup(saved)
        assert saved.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
backup.chmod(0o600)
print(backup)
PY
```

SQLite's backup API creates a consistent snapshot while the service is running. Do not copy an active database file directly, especially if journal/WAL files are present. Retain service/environment configuration securely; do not print secrets into logs.

For a short maintenance window, substitute the verified full commit hash below:

```sh
RELEASE_REVISION=verified_full_commit_hash
sudo systemctl stop typeform.service
git merge --ff-only "$RELEASE_REVISION"
cd backend
.venv/bin/python -m alembic upgrade head
sudo systemctl start typeform.service
sudo systemctl is-active typeform.service
curl --fail http://127.0.0.1:8000/api/v1/health
```

Run each step successfully before continuing. If a step fails, inspect the failure and use the rollback procedure. Install pinned dependencies in the existing environment only when requirements change. Do not run the seed script, recreate the database, overwrite `.env`, or delete the external data directory during updates. Caddy needs no restart for an ordinary application update.

Check public health, `/docs`, a creator-to-response journey and existing response counts after restarting. `/api/v1` alone intentionally returns 404. Health confirms database access, not that every feature has been tested.

## Rollback

For a code-only update with no incompatible schema change, stop the backend and check out the recorded previous commit with `git switch --detach PREVIOUS_FULL_COMMIT_HASH`. Start `typeform.service` again and check health. This keeps responses received since the backup. Reattach `main` deliberately when preparing the next update.

If recovery requires the old database, stop the service and first back up the current database using the procedure above. Restore the selected known-good backup using SQLite's backup API from a read-only backup connection into the live file, with all application database connections closed. Pair it with its matching application revision and verify integrity before starting. Restoring a backup removes answers received after that snapshot; preserve the failed database for recovery. Avoid an untested Alembic downgrade against production data.

## Frontend and automation

Deploy `frontend/` through Vercel with the public API variable above. Verify the deployed revision and smoke-test the public domain after an update; a successful Git push is not proof of a successful deployment.

GitHub Actions already checks tests, types, lint, formatting and builds. For this assignment, Vercel's repository integration and a deliberate SSH backend update are sufficient. Another automated SSH pipeline would require a privileged credential and migration/recovery controls; it is deferred until that need exists. No backend deployment secrets are stored in CI. A release tag should identify a verified submission revision; no tag is required to run the application.

## Verification boundary

The final audit checks HTTPS, CORS, hosted browser journeys, database integrity and data retention across the backend update. VM reboot recovery was reported verified by the owner; the final audit does not reboot the VM. See [testing](TESTING.md) for exact checks and remaining limits. Azure credits are time-limited; hosting is not guaranteed to remain free indefinitely. Keep a database backup before the credit/subscription ends.
