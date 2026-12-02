import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["127.0.0.1", "localhost"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw Error("Explicit disposable local database required.");
const sql = postgres(database, { max: 1 });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill("journal-local-review");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function publish(page: Page) {
  if (
    await page
      .getByRole("button", { name: "Save draft", exact: true })
      .isEnabled()
  )
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Publish saved draft", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Change summary")
    .fill("Verify preserved top section visibility in local fixture");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Publish", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Layout published" }),
  ).toBeVisible();
}
test.afterAll(async () => {
  await sql.end();
});
test("both opening sections can be hidden, preserved and restored through Site Layout", async ({
  page,
  context,
}) => {
  await login(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin/site-layout");
  const rows = page.locator(".composer-section-list > li");
  const count = await rows.count();
  await expect(rows.nth(0)).toContainText("Magazine introduction");
  await expect(rows.nth(1)).toContainText("Editorial feature");
  await page.getByText("Advanced settings", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove section", exact: true }),
  ).toBeDisabled();
  const title = await page
    .getByLabel("Section heading", { exact: true })
    .inputValue();
  await rows
    .nth(0)
    .getByRole("button", { name: "Hide Magazine introduction", exact: true })
    .click();
  await rows
    .nth(1)
    .getByRole("button", { name: "Hide Editorial feature", exact: true })
    .click();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved" }),
  ).toBeVisible();
  const publicPage = await context.newPage();
  await publicPage.goto("/");
  await expect(publicPage.locator(".magazine-intro")).toHaveCount(1);
  await expect(publicPage.locator(".lead-story")).toHaveCount(1);
  await publish(page);
  await publicPage.reload();
  await expect(publicPage.locator(".magazine-intro")).toHaveCount(0);
  await expect(publicPage.locator(".lead-story")).toHaveCount(0);
  expect(await rows.count()).toBe(count);
  await rows
    .nth(0)
    .getByRole("button", { name: "Show Magazine introduction", exact: true })
    .click();
  await rows
    .nth(1)
    .getByRole("button", { name: "Show Editorial feature", exact: true })
    .click();
  await publish(page);
  await publicPage.reload();
  await expect(publicPage.locator(".magazine-intro")).toHaveCount(1);
  await expect(publicPage.locator(".lead-story")).toHaveCount(1);
  await expect(page.getByLabel("Section heading", { exact: true })).toHaveValue(
    title,
  );
  await publicPage.close();
});
test("current unsaved article preview is private and does not publish or measure it", async ({
  page,
  context,
  browser,
}) => {
  await login(page);
  await page.goto("/admin/articles/create");
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill("Local private snapshot");
  await page
    .getByRole("textbox", { name: "Author", exact: true })
    .fill("Local editor");
  await page.getByRole("combobox", { name: /Category/ }).click();
  await page.getByRole("option").first().click();
  await page
    .locator(".tiptap[contenteditable=true]")
    .fill("Private local preview body.");
  const [before] = await sql`select count(*)::int n from articles`;
  await page.getByRole("button", { name: "Preview current draft" }).click();
  const link = page.getByRole("link", { name: "Open private preview" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  const preview = await context.newPage();
  const response = await preview.goto(href!);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(
    preview.getByRole("heading", {
      name: "Local private snapshot",
      exact: true,
    }),
  ).toBeVisible();
  expect((await sql`select count(*)::int n from articles`)[0].n).toBe(before.n);
  expect(
    (
      await sql`select count(*)::int n from articles where title='Local private snapshot'`
    )[0].n,
  ).toBe(0);
  const anonymous = await browser.newContext();
  const anon = await anonymous.newPage();
  await anon.goto(new URL(href!, page.url()).href);
  await expect(anon).toHaveURL(/\/admin\/login/);
  await anonymous.close();
  await preview.close();
});
test("distributor publication dialog traps focus, supports selects, and previews the public address", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/distributors");
  await page.getByRole("button", { name: "Add distributor" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page
    .getByRole("textbox", { name: "Street address", exact: true })
    .fill("100 Test Avenue");
  await page
    .getByRole("textbox", { name: "City", exact: true })
    .fill("Test City");
  await expect(
    dialog.getByRole("link", { name: "Preview address on map" }),
  ).toHaveAttribute("href", /100%20Test%20Avenue/);
  await page.getByRole("combobox", { name: "Organization type" }).click();
  await page.getByRole("option").first().click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => !!document.activeElement?.closest("dialog")),
  ).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Add distributor" }),
  ).toBeFocused();
});
