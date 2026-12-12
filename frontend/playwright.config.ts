import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const python =
  process.platform === "win32"
    ? '"../backend/.venv/Scripts/python.exe"'
    : "../backend/.venv/bin/python";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 12000 },
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.CI ? undefined : "chrome",
      },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: `${python} -m alembic -c ../backend/alembic.ini upgrade head && ${python} -m uvicorn app.main:app --app-dir ../backend --host 127.0.0.1 --port 8000`,
          url: "http://127.0.0.1:8000/api/v1/health",
          reuseExistingServer: !process.env.CI,
          timeout: 60000,
          env: { DATABASE_PATH: path.resolve("../backend/data/e2e.db") },
        },
        {
          command: "npm run dev",
          url: "http://127.0.0.1:3000",
          reuseExistingServer: !process.env.CI,
          timeout: 60000,
        },
      ],
});
