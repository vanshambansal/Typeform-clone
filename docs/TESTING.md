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

Verified locally: 56 backend tests and 21 production-browser journeys. Tests cover meaningful behaviours rather than a coverage percentage: relational constraints/migrations, revisions/lost acknowledgements, publication/history, all question types, validation, retries, branching, sessions, files, seed idempotency, preview isolation, drag sorting, settings, search, responsive navigation, switch geometry and desktop share height.

Browser tests use installed Chrome locally, Chromium in CI. They start servers when needed and reuse existing local servers otherwise. When starting their own backend they use `backend/data/e2e.db`; only their own test forms are deleted. For production verification, build and start the frontend before running the suite. Chrome viewport emulation is not real mobile/Safari testing.

## Continuous integration

[`.github/workflows/verify.yml`](../.github/workflows/verify.yml) runs backend tests/Ruff, frontend type/lint/format/build and browser journeys on push/pull requests. It uses a separate CI database and read-only repository permissions. Remote results are available in [GitHub Actions](https://github.com/vanshambansal/Typeform-clone/actions/workflows/verify.yml). The runner is pinned to Ubuntu 24.04, which supplies the project's Python 3.12.5 build; this avoids changes when ubuntu-latest moves to a newer operating system.

Changes are committed as coherent features/fixes with related regression tests and documentation. Environment examples are tracked; runtime `.env`, SQLite data, dependencies, builds and raw browser artifacts are excluded. Selected synthetic screenshots are maintained deliberately in `docs/screenshots/`.

The current upstream Starlette HTTPX adapter emits a deprecation warning; tests pass. No tool upgrade was made merely to hide that warning.
