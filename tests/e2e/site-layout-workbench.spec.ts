import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
import { PAGE_REGISTRY } from "../../features/site-layout/lib/pages";
import { mkdir } from "node:fs/promises";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Disposable localhost _test database required");
const sql = postgres(database, { max: 1 });
let backup: postgres.RowList<postgres.Row[]>;
let revisions: postgres.RowList<postgres.Row[]>;
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill("journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: new RegExp("^" + option) }).click();
}
test.beforeAll(async () => {
  await mkdir("test-results/site-layout-workbench", { recursive: true });
  backup = await sql`select * from site_page_layouts where page_key='about'`;
  revisions =
    await sql`select * from site_layout_revisions where page_key='about'`;
  await sql`delete from site_layout_revisions where page_key='about'`;
  await sql`delete from site_page_layouts where page_key='about'`;
});
test.afterAll(async () => {
  await sql`delete from site_layout_revisions where page_key='about'`;
  await sql`delete from site_page_layouts where page_key='about'`;
  if (backup.length) await sql`insert into site_page_layouts ${sql(backup)}`;
  if (revisions.length)
    await sql`insert into site_layout_revisions ${sql(revisions)}`;
  await sql.end();
});
test("default editing, visual insertion, synchronized quick editor, history and publication", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  await page.goto("/admin/site-layout?page=about");
  expect(
    (await sql`select * from site_page_layouts where page_key='about'`).length,
  ).toBe(0);
  const inspector = page.getByRole("group", { name: "Section inspector" });
  await inspector
    .getByLabel("Section name", { exact: true })
    .fill("About our publication");
  await expect(
    page.getByText("Working draft · Unsaved", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Undo layout change", exact: true })
    .click();
  await expect(
    inspector.getByLabel("Section name", { exact: true }),
  ).toHaveValue("About");
  await page
    .getByRole("button", { name: "Redo layout change", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Insert section before About our publication",
      exact: true,
    })
    .click();
  const library = page.getByRole("dialog", {
    name: "Add section",
    exact: true,
  });
  await select(page, "Section type", "Latest stories");
  await library
    .getByRole("button", { name: "Two-column grid", exact: true })
    .click();
  await library
    .getByRole("button", { name: "Insert section", exact: true })
    .click();
  await inspector
    .getByLabel("Section name", { exact: true })
    .fill("Our reading list");
  await inspector
    .getByLabel("Section heading", { exact: true })
    .fill("Workbench heading");
  await inspector
    .getByRole("button", { name: "Editorial list", exact: true })
    .click();
  await expect(
    inspector.getByLabel("Section name", { exact: true }),
  ).toHaveValue("Our reading list");
  const frame = page.frameLocator('iframe[title="About live preview"]');
  await expect(
    frame.getByRole("heading", { name: "Workbench heading", exact: true }),
  ).toBeVisible();
  await frame
    .getByRole("heading", { name: "Workbench heading", exact: true })
    .click();
  const quick = page.getByRole("group", { name: "Quick edit", exact: true });
  await expect(quick).toBeVisible();
  await quick.getByLabel("Quick heading").fill("Quick editor heading");
  await expect(
    inspector.getByLabel("Section heading", { exact: true }),
  ).toHaveValue("Quick editor heading");
  await expect(
    frame.getByRole("heading", { name: "Quick editor heading", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close quick edit", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Hide Our reading list", exact: true })
    .click();
  await expect(
    frame.getByText("Our reading list · Hidden", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Show Our reading list", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Move Our reading list down", exact: true })
    .click();
  await page.getByLabel("Find a page", { exact: true }).fill("article detail");
  await page
    .getByRole("combobox", { name: "Page or shared template", exact: true })
    .click();
  await page.getByRole("option", { name: /Article detail/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Discard unsaved changes?", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep editing", exact: true }).click();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Our reading list.*Editorial list/ }),
  ).toBeVisible();
  const publicBefore = await page.request.get("/about");
  expect(await publicBefore.text()).not.toContain("Quick editor heading");
  await page
    .getByRole("button", { name: "Publish saved draft", exact: true })
    .click();
  await page
    .getByLabel("Change summary", { exact: true })
    .fill("Workbench browser publication");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Layout published");
  expect(await (await page.request.get("/about")).text()).toContain(
    "Quick editor heading",
  );
  await page.getByText(/Revision history ·/).click();
  const initialRevision = page
    .locator(".composer-history li")
    .filter({ hasText: "Initial published defaults" });
  await initialRevision
    .getByRole("button", { name: "Restore", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Restore and publish", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Revision restored");
  expect(await (await page.request.get("/about")).text()).not.toContain(
    "Quick editor heading",
  );
  await select(page, "Use version as working draft", "Default layout");
  await page
    .getByRole("button", { name: "Use as working draft", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Page or shared template", exact: true })
    .click();
  await page.getByRole("option", { name: /Article detail/ }).click();
  await expect(page).toHaveURL(/page=article/);
  await expect(
    page
      .frameLocator('iframe[title="Article detail live preview"]')
      .locator(".article-detail"),
  ).toBeVisible();
});
for (const width of [320, 375, 768, 1024, 1440])
  test(`workbench and header hover reflow at ${width}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await login(page);
    await page.goto("/admin/site-layout");
    await expect(page.locator(".composer-insert").first()).toHaveCSS(
      "min-height",
      "44px",
    );
    await expect(page.locator(".composer-drag").first()).toHaveCSS(
      "min-width",
      "44px",
    );
    if (width <= 900)
      await page.getByRole("button", { name: "Preview", exact: true }).click();
    const frame = page.frameLocator('iframe[title="Homepage live preview"]');
    await expect(frame.locator(".editorial-home")).toBeVisible();
    await page.getByRole("button", { name: "Mobile", exact: true }).click();
    await expect(page.locator("iframe")).toHaveCSS("width", "375px");
    await page.getByRole("button", { name: "Desktop", exact: true }).click();
    await page
      .getByRole("button", { name: "Full-screen preview", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Full-screen layout preview" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: "Full-screen layout preview" }),
    ).not.toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    if (width === 1440) {
      await page
        .getByRole("link", { name: "Magazine editions", exact: true })
        .hover();
      await expect(
        page.locator(".admin-ribbon-item").filter({
          has: page.getByRole("link", {
            name: "Magazine editions",
            exact: true,
          }),
        }),
      ).toHaveCSS("box-shadow", "rgb(43, 27, 47) 0px -3px 0px 0px inset");
      await page.locator(".admin-ribbon").screenshot({
        path: "test-results/site-layout-workbench/header-hover.png",
      });
    }
    await page.screenshot({
      path: `test-results/site-layout-workbench/workbench-${width}.png`,
      fullPage: true,
    });
    if (width === 375 || width === 1440) {
      const axe = await new AxeBuilder({ page })
        .disableRules(["frame-tested"])
        .analyze();
      expect(
        axe.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        ),
      ).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

test("every registered page previews real route content behind authorization", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const entry of PAGE_REGISTRY) {
    const response = await page.goto(
      `/admin/site-layout?page=${encodeURIComponent(entry.key)}`,
    );
    expect(response?.status(), entry.key).toBe(200);
    const preview = page.frameLocator("iframe").first();
    await expect(
      preview.getByRole("heading", { level: 1 }).first(),
      entry.key,
    ).toBeVisible();
    if (entry.key === "category:shopping")
      await expect(
        preview.getByRole("heading", { name: "Shopping", exact: true }),
      ).toBeVisible();
    const privateResponse = await page.request.get(
      `/admin/site-layout/preview?page=${encodeURIComponent(entry.key)}`,
    );
    expect(privateResponse.status(), entry.key).toBe(200);
    expect(privateResponse.headers()["x-robots-tag"]).toContain("noindex");
    expect(privateResponse.headers()["cache-control"]).toMatch(
      process.env.JOURNAL_TEST_PRODUCTION ? /no-store/ : /no-cache|no-store/,
    );
  }
  const anonymous = await browser.newContext();
  const response = await anonymous.request.get(
    `${new URL(page.url()).origin}/admin/site-layout/preview?page=about`,
    { maxRedirects: 0 },
  );
  expect(response.status()).toBe(307);
  await anonymous.close();
  expect(errors).toEqual([]);
});
