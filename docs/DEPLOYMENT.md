# Deployment and release

Status: local production build verified; source is published on GitHub; hosting, automatic deployment and hosted persistence verification are pending. No provider is selected. Deployment requires free hosting with persistent native SQLite; ephemeral filesystems do not satisfy persistence.

## Runtime configuration

| Variable | Service | Meaning |
| --- | --- | --- |
| `DATABASE_PATH` | Backend | Absolute path on persistent storage; local relative paths resolve against `backend/` |
| `CORS_ORIGINS` | Backend | Comma-separated allowed public frontend origins |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend build | Public HTTPS API base ending in `/api/v1` |

The tracked `.env.example` files are templates, not loaded configuration. Without overrides, code defaults support local development. For local overrides, copy the frontend example to `frontend/.env.local` and the backend example to `backend/.env`. On a host, configure these variables in the service environment/settings; a physical dotenv file is optional. Frontend public values are captured at build time, so rebuild after changing the API URL. Runtime environment variables override the backend dotenv file. Both real dotenv paths are already ignored; keep the example templates tracked.

See tracked `.env.example` files. No external API key is required; never commit runtime credentials. Public frontend variables are not secret storage.

From `backend/`, run migrations with the environment's Python: `python -m alembic upgrade head`, then start `python -m uvicorn app.main:app --host 0.0.0.0 --port <assigned-port>`. Use the installed virtual environment interpreter. Run `python -m scripts.seed` explicitly only when sample data is wanted. Never seed/recreate the database at startup.

From `frontend/`, build with `npm run build` after setting the public API URL, then serve with `npm run start`. These are the application's existing scripts, not a verified provider recipe. Keep SQLite outside replaceable releases; start with one backend instance.

## Release verification

1. Confirm HTTPS, API readiness, CORS and correct public share links.
2. Run creator -> autosave -> publish -> anonymous response -> historical results; verify CSV and attachment downloads.
3. Test closing/reopening, public validation, themes, branching and partial completion.
4. Restart and redeploy the backend; confirm forms, responses and attachment bytes persist.
5. Verify a fresh clone/setup and a green remote CI run; add the real hosted link to README.
6. Use only synthetic demo data in the shared creator workspace.

For a simple consistent backup, stop the backend before copying SQLite; back up before migrations and retain a known-good application revision. Avoid downgrading schema against live data without a tested recovery plan.

Automatic deployment should be configured after choosing/validating the host, with verification before promotion. A release tag should identify the first verified hosted submission (for example `v1.0.0`), not imply a release that has not been tested. No deployment workflow, tag or GitHub release has been created yet.
