# Local setup


### 1. Prerequisites and clone

Install Git, Node.js/npm and Python 3.12 first. Verified versions: Node **22.18.0**, Python **3.12.5**. No external account or API key is required.

```sh
git clone https://github.com/vanshambansal/Typeform-clone.git
cd Typeform-clone
```

This folder is the **repository root**: it contains `frontend/`, `backend/` and this README. The following steps assume a fresh clone. If the repository already exists locally, use that copy instead of cloning over it.

### 2. Backend - terminal 1

Start from the repository root. Windows PowerShell:

```powershell
cd backend
py -3.12 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements-dev.txt -c requirements.lock
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m scripts.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Linux/macOS alternative, also starting from the repository root:

```sh
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt -c requirements.lock
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m scripts.seed
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The commands create an isolated Python environment, install pinned dependencies, apply database migrations, add sample data, and start the API on port 8000. `scripts.seed` is optional: omit it for an empty workspace. It skips existing fixture IDs and preserves unrelated forms; the application never seeds at startup.

**Keep terminal 1 running.** We call the environment's Python directly, so virtual-environment activation is unnecessary.

### 3. Frontend - terminal 2

Open a **new terminal at the repository root**, not inside `backend/`. These commands are the same on Windows, Linux and macOS:

```sh
cd frontend
npm ci
npm run dev
```

`npm ci` installs the frontend's locked dependencies. `npm run dev` starts the UI on port 3000. Keep this terminal running too; starting the frontend does not start the backend.

### 4. Open the application

- [Workspace](http://127.0.0.1:3000): start with Customer feedback or Event registration if you seeded data.
- [Interactive API docs](http://127.0.0.1:8000/docs): inspect and try API requests.
- [Readiness](http://127.0.0.1:8000/api/v1/health): check backend/database availability.

The browser loads the UI from port 3000; its requests go to the API on port 8000, which reads/writes SQLite. No separate database server is needed.

### 5. Optional configuration and later starts

Local code defaults already connect these two addresses. `.env.example` files are templates; they are not loaded automatically. To override defaults, copy `frontend/.env.example` to `frontend/.env.local` and `backend/.env.example` to `backend/.env`, then edit the copies. Both real files are ignored by Git. Restart after configuration changes; the frontend's public API URL also requires a fresh production build. See [deployment configuration](DEPLOYMENT.md).

For everyday development, run only the backend server command from `backend/` and `npm run dev` from `frontend/`. Reinstall when dependencies change and apply migrations when the schema changes; recreating the environment or reseeding each day is unnecessary. Stop either server with **Ctrl+C** in its terminal. If its port is occupied, stop the existing instance first.

For a production frontend locally, stop its dev server and run `npm run build`, then `npm run start` from `frontend/`. Keep the backend running separately.

