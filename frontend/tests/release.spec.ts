import { expect, test } from "@playwright/test";

const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

test("new visitors start in light mode even when their device prefers dark", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("API documentation renders without third-party network access", async ({
  page,
}) => {
  const origin = new URL(api).origin;
  const external: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).origin !== origin) {
      external.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(`${origin}/docs`);
  await expect(
    page.getByRole("heading", { name: /Typeform clone API/ }),
  ).toBeVisible();
  await expect(
    page
      .locator(".opblock-summary-path")
      .filter({ hasText: "/api/v1/forms" })
      .first(),
  ).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
