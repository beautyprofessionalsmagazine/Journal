import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
import { mkdir } from "node:fs/promises";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Use a disposable localhost _test database.");
const sql = postgres(database, { max: 1 });
const id = "83000000-0000-4000-8000-000000000001";
const artifacts = "test-results/admin-ribbon";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator(".admin-masthead")).toBeVisible();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
test.beforeAll(async () => {
  await mkdir(artifacts, { recursive: true });
  await sql`insert into articles (id,title,slug,category,author,description,tags,status,views,manual_views,view_count_mode,content_json) values (${id}, 'Ribbon workflow fixture', 'ribbon-workflow-fixture', 'Beauty', 'Local fixture author', 'Disposable workflow verification', ${["ribbon-test"]}, 'draft', 12, 50, 'actual', ${sql.json({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Original body for focus and undo verification." }] }] })}) on conflict(id) do update set views=12, manual_views=50, view_count_mode='actual'`;
});
test.afterAll(async () => {
  await sql`delete from articles where id=${id}`;
  await sql.end();
});
test("ribbon hover bridge, disclosures, keyboard palette and nested routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  await page.goto("/admin/articles?view=grid&category=Beauty&page=2");
  const trigger = page.getByRole("button", { name: "Articles: shortcuts" });
  await trigger.hover();
  const popup = page.locator("#admin-popup-articles");
  await expect(popup).toBeVisible();
  await popup.getByRole("link", { name: "Drafts", exact: true }).hover();
  await expect(popup).toBeVisible();
  await expect(
    popup.getByRole("link", { name: "Drafts", exact: true }),
  ).toHaveAttribute("href", /view=grid/);
  await trigger.click();
  await popup.getByRole("link").first().focus();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.locator(".admin-page-heading h1").click();
  await expect(popup).toHaveCount(0);
  await trigger.click();
  await page.getByRole("button", { name: "Create", exact: true }).focus();
  await expect(popup).toHaveCount(0);
  await page.getByRole("button", { name: "Account", exact: true }).click();
  const bounds = await page.locator("#admin-popup-account").boundingBox();
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1440);
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Search workspace", exact: true })
    .focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", {
    name: "Search workspace",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox").fill("no matching task");
  await expect(dialog.getByRole("status")).toHaveText("No matching actions");
  await dialog.getByRole("textbox").fill("Create article");
  await page.keyboard.press("ArrowDown");
  await expect(
    dialog.getByRole("link", { name: "Create article" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/admin\/articles\/create$/);
  await expect(
    page.locator('.admin-ribbon-link[aria-current="page"]'),
  ).toHaveText("Articles");
  await expect(
    page.locator('.admin-ribbon-link[href="/admin"]'),
  ).not.toHaveAttribute("aria-current");
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});
test("inline view settings validate, save manual/auto, cancel, and preserve measured data", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles?q=Ribbon+workflow");
  const trigger = page.getByRole("button", {
    name: "Edit displayed views for Ribbon workflow fixture",
  });
  await expect(trigger).toContainText("12 / Auto");
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Displayed views" });
  await dialog.getByRole("combobox", { name: "Display views from" }).click();
  await page.getByRole("option", { name: "Manual views", exact: true }).click();
  await dialog.getByLabel("Manual view count", { exact: true }).fill("-1");
  await dialog.getByRole("button", { name: "Save view settings" }).click();
  await expect(
    dialog.getByLabel("Manual view count", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await dialog.getByLabel("Manual view count", { exact: true }).fill("73");
  await dialog.getByRole("button", { name: "Save view settings" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toContainText("12 / 73");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole("combobox", { name: "Display views from" }).click();
  await page
    .getByRole("option", { name: "Auto (actual views)", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Save view settings" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toContainText("12 / Auto");
  const [row] =
    await sql`select views,manual_views,view_count_mode from articles where id=${id}`;
  expect(row).toMatchObject({
    views: "12",
    manual_views: "73",
    view_count_mode: "actual",
  });
  await trigger.click();
  await dialog.getByLabel("Manual view count", { exact: true }).fill("900");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(
    dialog.getByLabel("Manual view count", { exact: true }),
  ).toHaveValue("73");
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});
test("focus keeps the same TipTap node, content, undo and leave guard", async ({
  page,
}) => {
  await login(page);
  await page.goto(`/admin/articles/${id}/edit`);
  const editor = page.locator(".tiptap");
  await expect(editor).toBeVisible();
  await editor.evaluate((e) =>
    e.setAttribute("data-instance-test", "original"),
  );
  await editor.click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type(" Added text.");
  await page.getByRole("button", { name: "Focus mode", exact: true }).click();
  await expect(page.locator(".admin-appbar")).toBeHidden();
  await expect(editor).toHaveAttribute("data-instance-test", "original");
  await expect(editor).toContainText("Added text.");
  await page.keyboard.press("Escape");
  await expect(page.locator(".admin-appbar")).toBeVisible();
  await expect(editor).toHaveAttribute("data-instance-test", "original");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(editor).not.toContainText("Added text.");
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill("Unsaved ribbon fixture");
  await page
    .getByRole("link", { name: "Back to articles", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Leave this edit?" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("Unsaved ribbon fixture");
});
for (const width of [320, 360, 375, 390, 768, 1024, 1280, 1440]) {
  test(`responsive workspaces at ${width}px`, async ({ page }) => {
    test.setTimeout(180000);
    await login(page);
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const [name, path, ready] of [
      ["articles", "/admin/articles", ".article-library-table"],
      ["grid", "/admin/articles?view=grid", ".article-library-grid"],
      ["editor", `/admin/articles/${id}/edit`, ".tiptap"],
      ["campaigns", "/admin/advertising", ".ad-status-filters"],
      ["campaign-editor", "/admin/advertising/new", ".campaign-form"],
    ]) {
      await page.goto(path);
      await expect(page.locator(ready)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await noOverflow(page);
      await page.screenshot({
        path: `${artifacts}/after-${name}-${width}.png`,
        fullPage: true,
      });
      if (width === 375 || width === 1440) {
        const audit = await new AxeBuilder({ page }).analyze();
        expect(
          audit.violations.filter((v) =>
            ["serious", "critical"].includes(v.impact || ""),
          ),
          name,
        ).toEqual([]);
      }
    }
    if (width < 1100) {
      await page
        .getByRole("button", { name: "Разделы панели", exact: true })
        .click();
      await expect(page.locator("#admin-popup-workspace")).toBeVisible();
      await noOverflow(page);
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Разделы панели", exact: true }),
      ).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
}

test("touch disclosures and reduced-motion search remain usable", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  // newContext does not inherit the runner's baseURL.
  await page.goto(
    `${process.env.JOURNAL_TEST_URL || "http://localhost:3108"}/admin/login`,
  );
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in/i }).tap();
  await expect(page.locator(".admin-masthead")).toBeVisible();
  await page
    .getByRole("button", { name: "Workspace navigation", exact: true })
    .tap();
  await page
    .locator("#admin-popup-workspace")
    .getByRole("link", { name: "Articles", exact: true })
    .tap();
  await expect(page.locator(".article-library")).toBeVisible();
  await page.getByRole("button", { name: "Create", exact: true }).tap();
  await expect(page.locator("#admin-popup-create")).toBeVisible();
  await page.locator(".admin-page-heading h1").tap();
  await expect(page.locator("#admin-popup-create")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Search workspace", exact: true })
    .tap();
  await expect(
    page.getByRole("dialog", { name: "Search workspace" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Search workspace", exact: true }),
  ).toBeFocused();
  await noOverflow(page);
  expect(
    await page
      .getByRole("button", { name: "Create", exact: true })
      .evaluate((e) => getComputedStyle(e).transitionDuration),
  ).toMatch(/^0s(?:, 0s)*$/);
  await context.close();
});
