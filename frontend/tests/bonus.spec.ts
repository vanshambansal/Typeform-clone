import { expect, test, type APIRequestContext } from "@playwright/test";

const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";
const owned: string[] = [];
test.afterEach(async ({ request }) => {
  for (const id of owned.splice(0)) await request.delete(`${api}/forms/${id}`);
});

async function fixture(
  request: APIRequestContext,
  kinds: string[],
  branch = false,
) {
  const created = await (
    await request.post(`${api}/forms`, {
      data: { title: `Bonus journey ${Date.now()}` },
    })
  ).json();
  const id = created.form.id;
  owned.push(id);
  const questions = kinds.map((type, index) => ({
    id: crypto.randomUUID(),
    type,
    title: `${index + 1}. ${type}`,
    description: "",
    required: true,
    settings: type === "rating" ? { steps: 5 } : {},
    options: [],
    rules: [] as { value: boolean; target: string }[],
  }));
  if (branch) questions[0].rules = [{ value: true, target: questions[2].id }];
  const saved = await (
    await request.put(`${api}/forms/${id}/draft`, {
      data: {
        expected_revision: 1,
        draft: { title: `Bonus journey ${Date.now()}`, questions },
      },
    })
  ).json();
  expect(saved.revision).toBeTruthy();
  const publication = await request.post(`${api}/forms/${id}/publish`, {
    data: { expected_revision: saved.revision },
  });
  expect(publication.ok()).toBe(true);
  return {
    id,
    path: created.form.public_path,
    version: (await publication.json()).version_id,
  };
}

test("themes and ending settings publish, preview stays isolated, and CSV downloads", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  await page.getByRole("button", { name: "Design", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Gallery", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Botanical", exact: true })
    .click();
  await page.getByRole("combobox", { name: "Form font" }).selectOption("serif");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Done", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ending settings", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Thank-you title", exact: true })
    .fill("You made our day");
  await page
    .getByRole("textbox", { name: "Thank-you message", exact: true })
    .fill("A thoughtful response. Thank you.");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.locator(".save-status")).toHaveText("Saved");
  await page.getByRole("button", { name: "Preview form", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Form preview" });
  await expect(preview.locator(".respondent-screen")).toHaveCSS(
    "background-color",
    "rgb(242, 245, 237)",
  );
  await preview.getByRole("textbox", { name: "Your answer" }).fill("Preview");
  await preview.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    preview.getByRole("heading", { name: "You made our day" }),
  ).toBeVisible();
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  expect(
    (await (await request.get(`${api}/forms/${form.id}/activity`)).json())
      .started_count,
  ).toBe(0);
  await page
    .getByRole("button", { name: "Publish edits", exact: true })
    .click();
  await expect(page).toHaveURL(/\/share$/);
  await page.goto(form.path);
  await expect(page.locator(".respondent-screen")).toHaveCSS(
    "background-color",
    "rgb(242, 245, 237)",
  );
  await page.getByRole("textbox", { name: "Your answer" }).fill("CSV answer");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "You made our day" }),
  ).toBeVisible();
  await page.goto(`/forms/${form.id}/results`);
  await page.getByRole("button", { name: /^Responses \[/ }).click();
  await expect(page.locator(".responses-table")).toContainText("CSV answer");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("responses.csv");
});

test("conditional paths skip required questions and support going back to change the branch", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["yes_no", "short_text", "rating"], true);
  await page.goto(form.path);
  const yes = page.getByRole("button", { name: "Y Yes", exact: true });
  await expect(yes).toBeEnabled();
  await yes.click();
  await expect(page.getByRole("heading", { name: "3. rating" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Previous question", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Previous question", exact: true })
    .click();
  const no = page.getByRole("button", { name: "N No", exact: true });
  await expect(no).toBeEnabled();
  await no.click();
  await expect(
    page.getByRole("heading", { name: "2. short_text" }),
  ).toBeVisible();
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await expect(answer).toBeEnabled();
  await answer.fill("Reached the other path");
  await answer.press("Enter");
  await page.getByRole("button", { name: "5 stars", exact: true }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  expect(
    (await (await request.get(`${api}/forms/${form.id}/responses`)).json())
      .items[0].answers,
  ).toHaveLength(3);
});

test("partial answers survive refresh and completion updates the same session", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["short_text", "email"]);
  await page.goto(form.path);
  await page
    .getByRole("textbox", { name: "Your answer" })
    .fill("Saved before finishing");
  await expect(
    page.getByRole("status").filter({ hasText: "Progress saved" }),
  ).toBeVisible();
  const before = await (
    await request.get(`${api}/forms/${form.id}/activity`)
  ).json();
  expect(before.partial_count).toBe(1);
  await page.reload();
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await expect(answer).toHaveValue("Saved before finishing");
  await answer.press("Enter");
  await expect(answer).toBeEnabled();
  await answer.fill("saved@example.com");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  const after = await (
    await request.get(`${api}/forms/${form.id}/activity`)
  ).json();
  expect([
    after.started_count,
    after.completed_count,
    after.partial_count,
    after.completion_rate,
  ]).toEqual([1, 1, 0, 100]);
});

test("file questions store an attachment that can be downloaded from results", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["file_upload"]);
  const bytes = Buffer.from("%PDF-1.4\nSmall browser fixture");
  await page.goto(form.path);
  await page.getByLabel("Upload file").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: bytes,
  });
  await expect(page.getByText("sample.pdf", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove file", exact: true }).click();
  await expect(page.getByText("sample.pdf", { exact: true })).not.toBeVisible();
  await page.getByLabel("Upload file").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: bytes,
  });
  await expect(page.getByText("sample.pdf", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  await page.goto(`/forms/${form.id}/results`);
  await page.getByRole("button", { name: /^Responses \[/ }).click();
  await page
    .getByRole("button", { name: "View full response", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download attachment", exact: true })
    .click();
  expect((await download).suggestedFilename()).toBe("sample.pdf");
});

test("creator appearance and workspace display preferences persist", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Toggle dark mode", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Grid view", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "Grid view", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
