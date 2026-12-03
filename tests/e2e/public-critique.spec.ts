import { test, expect } from "@playwright/test";
import postgres from "postgres";

const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["127.0.0.1", "localhost"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
) {
  throw new Error(
    "An explicit disposable localhost _test database is required.",
  );
}
const sql = postgres(database, { max: 1 });
const ids = [1, 2, 3].map(
  (n) => `85000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
);

test.beforeAll(async () => {
  for (const [index, id] of ids.entries()) {
    await sql`insert into articles(id,title,slug,category,author,description,tags,status,published_at,content_json)
      values(${id},${`Public filter regression ${index + 1}`},${`public-filter-regression-${index + 1}`},'Beauty','Local verification author','Disposable test record.',${index === 0 ? ["Interview", "AI"] : ["Interview"]},'published',${index === 0 ? "2026-01-31T23:30:00Z" : "2026-02-01T00:30:00Z"},${sql.json({ type: "doc", content: [] })})`;
  }
});
test.afterAll(async () => {
  await sql`delete from articles where id in ${sql(ids)}`;
  await sql.end();
});

test("public category tags preserve the category and match the general explorer", async ({
  page,
}) => {
  for (const tag of ["Interview", "AI"]) {
    await page.goto(`/articles?category=Beauty&tag=${tag}`);
    const expected = await page
      .locator("#article-results .article-card h2 a")
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")).sort(),
      );
    expect(expected.length).toBeGreaterThan(0);
    await page.goto(`/category/beauty?tag=${tag}`);
    await expect(page.locator("main h1")).toHaveText("BEAUTY");
    await expect(
      page.getByRole("combobox", { name: "Category", exact: true }),
    ).toContainText("Beauty");
    expect(
      await page
        .locator("#article-results .article-card h2 a")
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute("href")).sort(),
        ),
    ).toEqual(expected);
    expect(
      await page.getByRole("region", { name: "Article filters" }).innerText(),
    ).not.toMatch(/[А-Яа-яЁё]/);
    await page
      .getByRole("button", { name: "Reset filters", exact: true })
      .click();
    await expect(page).toHaveURL(/\/category\/beauty$/);
  }
  await page.goto("/category/runway");
  await expect(
    page.getByRole("heading", { name: "No published stories yet" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Browse all stories", exact: true }).first(),
  ).toHaveAttribute("href", "/articles");
});

test("archive exposes UTC month jumps and retains complete story titles and dates", async ({
  page,
}) => {
  await page.goto("/archive");
  const month = page.getByRole("navigation", { name: "Archive months" });
  await expect(
    month.getByRole("link", { name: /January 2026/ }),
  ).toHaveAttribute("href", "#month-2026-01");
  await month.getByRole("link", { name: /January 2026/ }).click();
  await expect(page).toHaveURL(/#month-2026-01$/);
  await expect(page.locator("#month-2026-01 h2")).toHaveText("January 2026");
  await expect(page.locator("#month-2026-01 h3")).toContainText([
    "Public filter regression 1",
  ]);
  await expect(page.locator("#month-2026-01 time").first()).toHaveText(
    "January 31, 2026",
  );
});

test("navigation mode controls initial focus and traps forward and reverse Tab", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const opener = page.getByRole("button", { name: "Open menu", exact: true });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Explore the magazine" });
  const close = dialog.getByRole("button", {
    name: "Close explore the magazine",
  });
  await expect(close).toBeFocused();
  await page.waitForTimeout(700);
  for (const key of [
    "Shift+Tab",
    ...Array(20).fill("Tab"),
    ...Array(20).fill("Shift+Tab"),
  ]) {
    await page.keyboard.press(key);
    expect(
      await page.evaluate(
        () => !!document.activeElement?.closest(".navigation-dialog"),
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  await page
    .getByRole("button", { name: "Search articles", exact: true })
    .click();
  await expect(page.locator("#global-query")).toBeFocused();
});

test("partner modal restores the actual pointer or keyboard opener", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".partner-caption button").first().click();
  const more = page.locator(".partner-card-description button").first();
  await more.click();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".partner-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
});
