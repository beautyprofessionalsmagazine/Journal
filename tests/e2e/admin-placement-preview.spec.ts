import { test, expect } from "@playwright/test";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Use a disposable localhost _test database.");
const sql = postgres(database, { max: 1 });
const id = "84000000-0000-4000-8000-000000000001";
test.afterAll(async () => {
  await sql`delete from ad_events where campaign_id=${id}`;
  await sql`delete from ad_audit where campaign_id=${id}`;
  await sql`delete from ad_campaigns where id=${id}`;
  await sql.end();
});
test("saved preview resolves multiple candidates with real content and competing campaigns", async ({
  page,
  context,
  browser,
}) => {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const [source] =
    await sql`select data from ad_campaigns where id='81000000-0000-4000-8000-000000000001'`;
  const data = {
    ...source.data,
    name: "Local multi-position fixture",
    slots: [],
    startsAt: new Date(Date.now() - 60000).toISOString(),
    endsAt: null,
    priority: 100,
  };
  await sql`insert into ad_campaigns(id,state,data,draft) values(${id}, 'draft', ${sql.json(data)}, ${sql.json(data)}) on conflict(id) do update set data=excluded.data,draft=excluded.draft`;
  await page.goto(`/admin/advertising/${id}`);
  await expect(
    page.getByLabel("Название кампании", { exact: true }),
  ).toHaveValue(data.name);
  // Select two actual available slots through the editor, preserving the real IDs.
  const choices = page.locator(
    '.campaign-placement-options input[type="checkbox"]:enabled',
  );
  expect(await choices.count()).toBeGreaterThanOrEqual(2);
  for (const checkbox of await choices.all()) await checkbox.uncheck();
  await choices.nth(0).check();
  await choices.nth(1).check();
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Черновик сохранён");
  const [saved] = await sql`select data,draft from ad_campaigns where id=${id}`;
  const selected = (saved.draft || saved.data).slots;
  expect(selected).toHaveLength(2);
  await page
    .getByLabel("Название кампании", { exact: true })
    .fill("Unsaved name is separate");
  const preview = await context.newPage();
  const response = await preview.goto(`/admin/advertising/preview?id=${id}`);
  expect(response!.headers()["x-robots-tag"]).toContain("noindex");
  expect(response!.headers()["cache-control"]).toMatch(
    process.env.JOURNAL_TEST_PRODUCTION ? /no-store/ : /no-cache|no-store/,
  );
  await expect(preview.locator("[data-preview-candidate]")).toHaveCount(2);
  await expect(preview.locator(`[data-campaign="${id}"]`)).toHaveCount(1);
  expect(await preview.locator("[data-campaign]").count()).toBeLessThanOrEqual(
    2,
  );
  for (const slot of selected)
    await expect(
      preview.locator(`[data-preview-candidate="${slot}"]`),
    ).toBeVisible();
  await preview.setViewportSize({ width: 375, height: 900 });
  expect(
    await preview.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await preview.screenshot({
    path: "test-results/admin-ribbon/placement-candidates-mobile.png",
    fullPage: true,
  });
  const [events] =
    await sql`select count(*)::int as count from ad_events where campaign_id=${id}`;
  expect(events.count).toBe(0);
  await expect(
    page.getByLabel("Название кампании", { exact: true }),
  ).toHaveValue("Unsaved name is separate");
  const anon = await browser.newContext();
  const unauthenticated = await anon.newPage();
  await unauthenticated.goto(
    new URL(`/admin/advertising/preview?id=${id}`, page.url()).href,
  );
  await expect(unauthenticated).toHaveURL(/\/admin\/login/);
  await anon.close();
  await preview.close();
  // Publish a future schedule only for this disposable fixture.
  await page.getByLabel("Название кампании", { exact: true }).fill(data.name);
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  await page.getByLabel("Начало · UTC", { exact: true }).fill(future);
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Черновик сохранён");
  await page
    .getByRole("button", { name: "Опубликовать / запланировать", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Опубликовать / запланировать", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Кампания опубликована");
  const [scheduled] =
    await sql`select state,data from ad_campaigns where id=${id}`;
  expect(scheduled.state).toBe("active");
  expect(scheduled.data.startsAt).toBe(`${future}:00.000Z`);
  await page.goto(`/admin/advertising?q=${encodeURIComponent(data.name)}`);
  await expect(page.locator(`[data-campaign-row="${id}"]`)).toContainText(
    "Запланировано",
  );
});
