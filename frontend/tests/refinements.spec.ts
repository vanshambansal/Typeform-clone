import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

const api = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";
const owned: string[] = [];
test("creator switches stay inside their tracks and desktop sharing fits", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["long_text"]);
  await page.setViewportSize({ width: 1382, height: 766 });
  await page.goto(`/forms/${form.id}/edit`);
  await expect(page.locator(".canvas-answer textarea")).toBeVisible();
  expect(
    (await page.locator(".canvas-answer textarea").boundingBox())!.height,
  ).toBeLessThan(60);
  await expect(page.locator(".answer-hint")).toHaveCount(0);
  await expect(
    page.getByRole("combobox", { name: "Question mapped to" }),
  ).toHaveCount(0);
  const toggle = page.getByRole("switch", {
    name: "Max characters",
    exact: true,
  });
  await toggle.click();
  await expect(toggle).toHaveAttribute("data-state", "checked");
  await expect
    .poll(async () =>
      toggle.evaluate((root) => {
        const track = root.getBoundingClientRect();
        const thumb = root
          .querySelector('[data-slot="switch-thumb"]')!
          .getBoundingClientRect();
        return thumb.left >= track.left && thumb.right <= track.right;
      }),
    )
    .toBe(true);
  await page
    .getByRole("button", { name: "Toggle dark mode", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page
    .getByRole("button", { name: "Toggle dark mode", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto(`/forms/${form.id}/share`);
  await expect(page.getByRole("heading", { name: /Choose how/ })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true);
  await page.goto(form.path);
  const answer = page.getByRole("textbox", {
    name: "Your answer",
    exact: true,
  });
  await expect(answer).toBeVisible();
  const emptyHeight = (await answer.boundingBox())!.height;
  expect(emptyHeight).toBeLessThanOrEqual(60);
  await answer.fill("First line\nSecond line\nThird line\nFourth line");
  expect((await answer.boundingBox())!.height).toBeGreaterThan(emptyHeight);
});
test.afterEach(async ({ request }) => {
  for (const id of owned.splice(0)) await request.delete(`${api}/forms/${id}`);
});
async function fixture(
  request: APIRequestContext,
  kinds = ["short_text", "email", "multiple_choice"],
) {
  const created = await (
    await request.post(`${api}/forms`, {
      data: { title: `Visual verification ${Date.now()}` },
    })
  ).json();
  const id = created.form.id;
  owned.push(id);
  const questions = kinds.map((type) => ({
    id: crypto.randomUUID(),
    type,
    title: `Question ${type}`,
    description: "",
    required: true,
    settings: {},
    options:
      type === "multiple_choice"
        ? [
            { id: crypto.randomUUID(), label: "First choice" },
            { id: crypto.randomUUID(), label: "Second choice" },
          ]
        : [],
  }));
  const saved = await (
    await request.put(`${api}/forms/${id}/draft`, {
      data: { expected_revision: 1, draft: { ...created.draft, questions } },
    })
  ).json();
  const publication = await request.post(`${api}/forms/${id}/publish`, {
    data: { expected_revision: saved.revision },
  });
  expect(publication.ok()).toBe(true);
  const published = await (
    await request.get(`${api}/public/forms/${created.form.public_slug}`)
  ).json();
  return {
    id,
    path: created.form.public_path,
    slug: created.form.public_slug,
    questions,
    published,
  };
}
async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  inspect?: () => Promise<void>,
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y + 8, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 15 });
  await inspect?.();
  await page.mouse.up();
}

test("pointer dragging reorders whole question cards and choices; the outline split resizes", async ({
  page,
  request,
}) => {
  const form = await fixture(request);
  await page.goto(`/forms/${form.id}/edit`);
  const rows = page.locator(".outline-question");
  await expect(rows).toHaveCount(3);
  const first = (await rows.nth(0).boundingBox())!;
  const second = (await rows.nth(1).boundingBox())!;
  await drag(
    page,
    { x: first.x + 130, y: first.y + 24 },
    { x: second.x + 190, y: second.y + 28 },
    async () => {
      expect((await rows.first().boundingBox())!.x).toBeCloseTo(first.x, 0);
      expect(
        await page
          .locator(".outline-scroll")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      ).toBe(true);
    },
  );
  const draftUrl = `${api}/forms/${form.id}/draft`;
  await expect
    .poll(async () =>
      (await (await request.get(draftUrl)).json()).draft.questions.map(
        (q: { id: string }) => q.id,
      ),
    )
    .toEqual([
      form.questions[1].id,
      form.questions[0].id,
      form.questions[2].id,
    ]);
  await page
    .locator(".outline-question-select")
    .filter({ hasText: "Question multiple_choice" })
    .click();
  const option1 = (await page
    .getByRole("button", { name: "Drag choice 1", exact: true })
    .boundingBox())!;
  const option2 = (await page
    .getByRole("button", { name: "Drag choice 2", exact: true })
    .boundingBox())!;
  await drag(
    page,
    { x: option1.x + 8, y: option1.y + 8 },
    { x: option2.x + 8, y: option2.y + 10 },
  );
  await expect
    .poll(async () =>
      (
        await (await request.get(draftUrl)).json()
      ).draft.questions[2].options.map((o: { id: string }) => o.id),
    )
    .toEqual([
      form.questions[2].options[1].id,
      form.questions[2].options[0].id,
    ]);
  const split = page.getByRole("separator", {
    name: "Resize pages and endings panels",
  });
  const before = Number(await split.getAttribute("aria-valuenow"));
  await split.focus();
  await split.press("ArrowDown");
  await expect(split).toHaveAttribute("aria-valuenow", String(before + 5));
  await expect(page.locator(".save-status")).toHaveText("Saved");
  await page.reload();
  await expect(page.locator(".outline-question-select").first()).toContainText(
    "Question email",
  );
});

test("character limits and custom placeholders autosave, preview and publish", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  await page
    .getByRole("button", { name: "Publication history", exact: true })
    .click();
  const history = page.getByRole("dialog", {
    name: "Publication history",
    exact: true,
  });
  await expect(history).toContainText("Version 1");
  await expect(history).toContainText("Current");
  await history.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("switch", { name: "Max characters", exact: true })
    .click();
  await page.getByRole("spinbutton", { name: "Maximum characters" }).fill("5");
  await page
    .getByRole("switch", { name: "Custom placeholder text", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Placeholder text", exact: true })
    .fill("Your name");
  await expect(page.getByPlaceholder("Your name")).toBeVisible();
  await expect(page.locator(".save-status")).toHaveText("Saved");
  await page
    .getByRole("button", { name: "Publish edits", exact: true })
    .click();
  await expect(page).toHaveURL(/\/share$/);
  await page.goto(form.path);
  const input = page.getByRole("textbox", { name: "Your answer", exact: true });
  await expect(input).toHaveAttribute("placeholder", "Your name");
  await expect(input).toHaveAttribute("maxlength", "5");
  await input.fill("Ada");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByTestId("thank-you")).toBeVisible();
});

test("response search, column resizing and side-panel navigation work together", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["short_text"]);
  for (const name of ["Alpha respondent", "Beta respondent"]) {
    const response = await request.post(
      `${api}/public/forms/${form.slug}/responses`,
      {
        data: {
          version_id: form.published.version_id,
          request_key: crypto.randomUUID(),
          answers: [
            {
              question_id: form.published.definition.questions[0].id,
              value: name,
            },
          ],
        },
      },
    );
    expect(response.ok()).toBe(true);
  }
  await page.goto(`/forms/${form.id}/results`);
  await expect(
    page.getByRole("heading", { name: "Form performance", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Responses \[/ }).click();
  await expect(page.locator(".responses-table")).toContainText(
    "Beta respondent",
  );
  await page.getByRole("textbox", { name: "Search responses" }).fill("Alpha");
  await expect(page.locator(".responses-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".responses-table")).toContainText(
    "Alpha respondent",
  );
  const column = page.getByRole("separator", { name: "Resize column 1" });
  await column.focus();
  await column.press("ArrowRight");
  await expect(column).toHaveAttribute("aria-valuenow", "240");
  await page.getByRole("textbox", { name: "Search responses" }).fill("");
  await expect(page.locator(".responses-table tbody tr")).toHaveCount(2);
  await page
    .getByRole("button", { name: "View full response", exact: true })
    .first()
    .click();
  const detail = page.getByRole("dialog");
  await expect(detail).toContainText("Beta respondent");
  await page
    .getByRole("button", { name: "Next response", exact: true })
    .click();
  await expect(detail).toContainText("Alpha respondent");
  await expect(
    page.getByRole("button", { name: "Previous response", exact: true }),
  ).toBeEnabled();
  await detail.getByRole("button", { name: "Close", exact: true }).click();
  const added = await request.post(
    `${api}/public/forms/${form.slug}/responses`,
    {
      data: {
        version_id: form.published.version_id,
        request_key: crypto.randomUUID(),
        answers: [
          {
            question_id: form.published.definition.questions[0].id,
            value: "Gamma after refresh",
          },
        ],
      },
    },
  );
  expect(added.ok()).toBe(true);
  await page
    .getByRole("button", { name: "Refresh results", exact: true })
    .click();
  await expect(page.locator(".responses-table tbody tr")).toHaveCount(3);
  await expect(page.locator(".responses-table")).toContainText(
    "Gamma after refresh",
  );
  await page.getByRole("combobox", { name: "Results version" }).click();
  await page.getByRole("option", { name: "All versions", exact: true }).click();
  await expect(
    page.locator(".responses-table th").filter({ hasText: /^Version$/ }),
  ).toBeVisible();
});

test("summary text and version controls remain readable and contained on narrow screens", async ({
  page,
  request,
}) => {
  const form = await fixture(request, [
    "number",
    "multiple_choice",
    "short_text",
  ]);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/forms/${form.id}/results`);
  await page
    .getByRole("button", { name: "Response summary", exact: true })
    .click();
  await expect(page.locator(".summary-card")).toHaveCount(3);
  expect(
    await page
      .locator(".summary-card h2")
      .first()
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page
        .locator(".numeric-summary")
        .evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .getByRole("button", { name: "Toggle dark mode", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("combobox", { name: "Results version" }).click();
  await expect(
    page.getByRole("option", { name: "Version 1 - Live", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("device previews restart without storing responses and final keyboard submission is explicit", async ({
  page,
  request,
}) => {
  const form = await fixture(request, ["short_text"]);
  await page.goto(`/forms/${form.id}/edit`);
  await page.getByRole("button", { name: "Preview form", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Form preview" });
  const input = preview.getByRole("textbox", {
    name: "Your answer",
    exact: true,
  });
  await input.fill("Preview answer");
  await preview
    .getByRole("button", { name: "Tablet preview", exact: true })
    .click();
  await expect(input).toHaveValue("Preview answer");
  await preview
    .getByRole("button", { name: "Mobile preview", exact: true })
    .click();
  await expect(input).toHaveValue("Preview answer");
  await preview
    .getByRole("button", { name: "Restart preview", exact: true })
    .click();
  await expect(input).toHaveValue("");
  expect(
    (await (await request.get(`${api}/forms/${form.id}/responses`)).json())
      .total,
  ).toBe(0);
  expect(
    (await (await request.get(`${api}/forms/${form.id}/activity`)).json())
      .started_count,
  ).toBe(0);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await page.goto(form.path);
  const publicInput = page.getByRole("textbox", {
    name: "Your answer",
    exact: true,
  });
  await publicInput.fill("Real answer");
  await publicInput.press("Enter");
  await expect(publicInput).toBeVisible();
  await publicInput.press("Control+Enter");
  await expect(page.getByTestId("thank-you")).toBeVisible();
  expect(
    (await (await request.get(`${api}/forms/${form.id}/responses`)).json())
      .total,
  ).toBe(1);
});
