import { expect, test, type APIRequestContext } from "@playwright/test";

const apiBase = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";
const ownedForms: string[] = [];

test("question limit disables adding and duplicating before a save fails", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(
    request,
    Array.from({ length: 100 }, () => "short_text"),
  );
  await page.goto(`/forms/${form.id}/edit`);
  await expect(
    page.getByRole("button", { name: "Add content", exact: true }).first(),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Options for question 1", exact: true })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Duplicate", exact: true }),
  ).toBeDisabled();
});

test("reopening a visited builder reads the latest saved title", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  await expect(
    page.getByRole("textbox", { name: "Question text", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Back to workspace", exact: true })
    .click();
  await expect(page).toHaveURL(
    new URL("/", process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000").href,
  );
  const remote = await (
    await request.get(`${apiBase}/forms/${form.id}/draft`)
  ).json();
  const renamed = await request.patch(`${apiBase}/forms/${form.id}`, {
    data: { expected_revision: remote.revision, title: "Renamed while away" },
  });
  expect(renamed.status()).toBe(200);
  await page.locator(`a[href*="${form.id}/edit"]`).first().click();
  await expect(page.locator(".form-breadcrumb-title")).toHaveText(
    "Renamed while away",
  );
});

test("choice letter shortcuts select the displayed answers", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["multiple_choice", "yes_no"]);
  await page.goto(form.path);
  const choice = page.getByRole("button", {
    name: "A First choice",
    exact: true,
  });
  await expect(choice).toBeEnabled();
  await choice.press("b");
  await expect(page.getByRole("heading", { name: "2. yes_no" })).toBeVisible();
  const yes = page.getByRole("button", { name: "Y Yes", exact: true });
  await expect(yes).toBeEnabled();
  await yes.press("n");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  const data = await (
    await request.get(`${apiBase}/forms/${form.id}/responses`)
  ).json();
  expect(
    data.items[0].answers.some(
      (answer: { value: unknown }) => answer.value === false,
    ),
  ).toBe(true);
});

test.afterEach(async ({ request }) => {
  for (const id of ownedForms.splice(0))
    await request.delete(`${apiBase}/forms/${id}`);
});

test("builder duplicates, deletes and keyboard-reorders questions with stable identities", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, [
    "short_text",
    "email",
    "number",
  ]);
  await page.goto(`/forms/${form.id}/edit`);
  const draftUrl = `${apiBase}/forms/${form.id}/draft`;
  const original = (await (await request.get(draftUrl)).json()).draft.questions;
  await page
    .getByRole("button", { name: "Options for question 1", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Duplicate", exact: true }).click();
  await expect
    .poll(
      async () =>
        (await (await request.get(draftUrl)).json()).draft.questions.length,
    )
    .toBe(4);
  const duplicated = (await (await request.get(draftUrl)).json()).draft
    .questions;
  expect(duplicated[1].id).not.toBe(original[0].id);
  await page
    .getByRole("button", { name: "Options for question 2", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await (await request.get(draftUrl)).json()).draft.questions.length,
    )
    .toBe(3);
  const handle = page.getByRole("button", {
    name: "Drag question 1",
    exact: true,
  });
  await handle.focus();
  await handle.press("Space");
  // Wait for keyboard activation and collision measurement before moving.
  const announcement = page
    .getByRole("status")
    .filter({ hasText: "droppable area" });
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  await expect(announcement).toContainText(`droppable area ${original[0].id}.`);
  await handle.press("ArrowDown");
  await expect(announcement).toContainText(`droppable area ${original[1].id}.`);
  await handle.press("Space");
  await expect
    .poll(async () =>
      (await (await request.get(draftUrl)).json()).draft.questions.map(
        (question: { id: string }) => question.id,
      ),
    )
    .toEqual([original[1].id, original[0].id, original[2].id]);
});

async function publishedFixture(request: APIRequestContext, kinds: string[]) {
  const created = await (
    await request.post(`${apiBase}/forms`, {
      data: { title: `Browser journey ${Date.now()}` },
    })
  ).json();
  const id = created.form.id;
  ownedForms.push(id);
  const questions = kinds.map((type, index) => ({
    id: crypto.randomUUID(),
    type,
    title: `${index + 1}. ${type}`,
    description: "",
    required: true,
    settings: type === "rating" ? { steps: 5 } : {},
    options: ["multiple_choice", "dropdown"].includes(type)
      ? ["First choice", "Second choice"].map((label) => ({
          id: crypto.randomUUID(),
          label,
        }))
      : [],
  }));
  const saved = await (
    await request.put(`${apiBase}/forms/${id}/draft`, {
      data: {
        expected_revision: 1,
        draft: { title: "A conversation worth having", questions },
      },
    })
  ).json();
  await request.post(`${apiBase}/forms/${id}/publish`, {
    data: { expected_revision: saved.revision },
  });
  return { id, path: created.form.public_path };
}

test("creator builds, previews, publishes and reads a real response", async ({
  page,
  request,
  context,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Create form", exact: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Form name" })
    .fill("A browser-built conversation");
  const creation = page.waitForResponse(
    (response) =>
      response.url() === `${apiBase}/forms` &&
      response.request().method() === "POST",
  );
  await dialog
    .getByRole("button", { name: "Create form", exact: true })
    .click();
  const created = await (await creation).json();
  ownedForms.push(created.form.id);
  await expect(page).toHaveURL(/\/edit$/);
  await page
    .getByRole("button", { name: "Add content", exact: true })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Short Text", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Question text", exact: true })
    .fill("What should we call you?");
  await page.getByRole("switch", { name: "Required", exact: true }).click();
  await expect
    .poll(
      async () =>
        (
          await (
            await request.get(`${apiBase}/forms/${created.form.id}/draft`)
          ).json()
        ).draft.questions[0]?.title,
    )
    .toBe("What should we call you?");
  await expect(page.locator(".save-status")).toHaveText("Saved");

  await page.getByRole("button", { name: "Preview form", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Form preview" });
  await preview
    .getByRole("textbox", { name: "Your answer" })
    .fill("Preview only");
  await preview.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(preview.getByTestId("thank-you")).toBeVisible();
  expect(
    (
      await (
        await request.get(`${apiBase}/forms/${created.form.id}/responses`)
      ).json()
    ).total,
  ).toBe(0);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  await expect(
    page.getByText("Your form is live", { exact: true }),
  ).toBeVisible();

  const respondent = await context.newPage();
  await respondent.goto(created.form.public_path);
  await respondent.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    respondent.getByRole("alert").filter({ hasText: "Please fill this in" }),
  ).toBeVisible();
  await respondent
    .getByRole("textbox", { name: "Your answer" })
    .fill("Ada Lovelace");
  await respondent.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(respondent.getByTestId("thank-you")).toBeVisible();
  await respondent.close();
  await page.getByRole("link", { name: "View results", exact: true }).click();
  await page.getByRole("button", { name: /^Responses \[/ }).click();
  await expect(page.locator(".responses-table")).toContainText("Ada Lovelace");
  await page
    .getByRole("button", { name: "View full response", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "What should we call you?",
  );
  await expect(page.getByRole("dialog")).toContainText("Ada Lovelace");
});

test("respondent completes all eight types with zero, false and keyboard navigation", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, [
    "short_text",
    "email",
    "number",
    "multiple_choice",
    "rating",
    "yes_no",
    "long_text",
    "dropdown",
  ]);
  await page.goto(form.path);
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await answer.fill("Grace");
  await answer.press("Enter");
  await expect(page.getByRole("heading", { name: "2. email" })).toBeVisible();
  await expect(answer).toBeEnabled();
  await answer.fill("invalid");
  await answer.press("Enter");
  await expect(
    page.getByText("Hmm… that email doesn't look right"),
  ).toBeVisible();
  await answer.fill("grace@example.com");
  await answer.press("Enter");
  await expect(page.getByRole("heading", { name: "3. number" })).toBeVisible();
  const numeric = page.getByRole("spinbutton", { name: "Your answer" });
  await expect(numeric).toBeEnabled();
  await numeric.fill("0");
  await numeric.press("Enter");
  await expect(
    page.getByRole("heading", { name: "4. multiple_choice" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "A First choice" }).click();
  await expect(page.getByRole("heading", { name: "5. rating" })).toBeVisible();
  await page.getByRole("button", { name: "4 stars", exact: true }).click();
  await expect(page.getByRole("heading", { name: "6. yes_no" })).toBeVisible();
  await page.getByRole("button", { name: "N No", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "7. long_text" }),
  ).toBeVisible();
  await expect(answer).toBeEnabled();
  await answer.fill("First line\nSecond line");
  await answer.press("Control+Enter");
  await expect(
    page.getByRole("heading", { name: "8. dropdown" }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Choose an answer" }).click();
  await page
    .getByRole("option", { name: "Second choice", exact: true })
    .click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  const responses = await (
    await request.get(`${apiBase}/forms/${form.id}/responses`)
  ).json();
  expect(responses.total).toBe(1);
  expect(
    responses.items[0].answers.map((item: { value: unknown }) => item.value),
  ).toEqual(expect.arrayContaining([0, false, 4, "Grace"]));
});

test("a lost submission acknowledgement retries without creating a duplicate", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text"]);
  await page.goto(form.path);
  await page
    .getByRole("textbox", { name: "Your answer" })
    .fill("One response only");
  await page.route(
    "**/public/forms/*/responses",
    async (route) => {
      await route.fetch();
      await route.abort("failed");
    },
    { times: 1 },
  );
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Retry submission", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your answer" }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Retry submission", exact: true })
    .click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  expect(
    (await (await request.get(`${apiBase}/forms/${form.id}/responses`)).json())
      .total,
  ).toBe(1);
});

test("autosave preserves newer edits while an earlier acknowledgement is delayed", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  const prompt = page.getByRole("textbox", {
    name: "Question text",
    exact: true,
  });
  await expect(prompt).toBeVisible();
  let release!: () => void;
  let committed!: () => void;
  const acknowledgement = new Promise<void>((resolve) => {
    release = resolve;
  });
  const saved = new Promise<void>((resolve) => {
    committed = resolve;
  });
  await page.route(`**/forms/${form.id}/draft`, async (route) => {
    if (route.request().method() !== "PUT") return route.continue();
    const response = await route.fetch();
    committed();
    await acknowledgement;
    await route.fulfill({ response });
  });
  await prompt.fill("First batch");
  await saved;
  try {
    await prompt.fill("Newer edits must survive");
    await expect(prompt).toHaveValue("Newer edits must survive");
  } finally {
    release();
  }
  await expect(page.locator(".save-status")).toHaveText("Saved");
  expect(
    (await (await request.get(`${apiBase}/forms/${form.id}/draft`)).json())
      .draft.questions[0].title,
  ).toBe("Newer edits must survive");
});

test("failed saves retain local edits and recover a lost acknowledgement", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  const prompt = page.getByRole("textbox", {
    name: "Question text",
    exact: true,
  });
  await expect(prompt).toBeVisible();
  let mode: "offline" | "lost-ack" = "offline";
  await page.route(`**/forms/${form.id}/draft`, async (route) => {
    if (route.request().method() !== "PUT") return route.continue();
    if (mode === "lost-ack") await route.fetch();
    await route.abort("failed");
  });
  await prompt.fill("Keep this local draft");
  await expect(
    page.getByRole("button", { name: "Retry save", exact: true }),
  ).toBeVisible();
  await expect(prompt).toHaveValue("Keep this local draft");
  await page.getByRole("link", { name: "Share", exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  mode = "lost-ack";
  await page.getByRole("button", { name: "Retry save", exact: true }).click();
  await expect(page.locator(".save-status")).toHaveText("Saved");
  expect(
    (await (await request.get(`${apiBase}/forms/${form.id}/draft`)).json())
      .draft.questions[0].title,
  ).toBe("Keep this local draft");
});

test("another creator's revision cannot silently overwrite local edits", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  const prompt = page.getByRole("textbox", {
    name: "Question text",
    exact: true,
  });
  await expect(prompt).toBeVisible();
  const remote = await (
    await request.get(`${apiBase}/forms/${form.id}/draft`)
  ).json();
  remote.draft.questions[0].title = "Saved in another tab";
  await request.put(`${apiBase}/forms/${form.id}/draft`, {
    data: { expected_revision: remote.revision, draft: remote.draft },
  });
  await prompt.fill("My unsaved local edit");
  await expect(page.locator(".save-status")).toHaveText("Save failed");
  await expect(prompt).toHaveValue("My unsaved local edit");
  expect(
    (await (await request.get(`${apiBase}/forms/${form.id}/draft`)).json())
      .draft.questions[0].title,
  ).toBe("Saved in another tab");
});

test("mobile search and respondent backwards navigation preserve answers", async ({
  page,
  request,
}) => {
  const form = await publishedFixture(request, ["short_text", "number"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Search forms" })
    .filter({ visible: true })
    .fill("A conversation worth having");
  await expect(
    page.getByRole("link", { name: /A conversation worth having/ }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto(form.path);
  const answer = page.getByRole("textbox", { name: "Your answer" });
  await answer.fill("Answer retained");
  await answer.press("Enter");
  await expect(page.getByRole("spinbutton")).toBeEnabled();
  await page
    .getByRole("button", { name: "Previous question", exact: true })
    .click();
  await expect(answer).toBeEnabled();
  await expect(answer).toHaveValue("Answer retained");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await answer.press("Enter");
  await expect(page.getByRole("spinbutton")).toBeEnabled();
  await page.getByRole("spinbutton").fill("0");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
});
