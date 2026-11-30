import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error(
    "Release browser tests require an explicit disposable local database.",
  );
const sql = postgres(database, { max: 1 });
const artifacts = "test-results/advertising-release";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
}
async function reflow(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
}
test.beforeAll(async () => {
  await mkdir(artifacts, { recursive: true });
  await sharp({
    create: { width: 970, height: 250, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile("/tmp/journal-section-fixture.png");
  await sharp({
    create: { width: 300, height: 250, channels: 3, background: "#d3cbdc" },
  })
    .png()
    .toFile("/tmp/journal-mobile-fixture.png");
});
test.afterAll(async () => {
  await sql.end();
});
test("public and admin responsive layouts, no homepage PDF loading, navigation and accessibility", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const pdfRequests: string[] = [];
  page.on("request", (r) => {
    if (/\.pdf(?:\?|$)|pdf\.worker/.test(r.url())) pdfRequests.push(r.url());
  });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator(".lead-story h2")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await reflow(page);
    expect(
      await page
        .locator(".lead-story h2")
        .evaluate((e) => e.getBoundingClientRect().top),
    ).toBeLessThan(650);
    await page.screenshot({ path: `${artifacts}/home-${width}.png` });
  }
  expect(pdfRequests).toEqual([]);
  const axe = await new AxeBuilder({ page }).analyze();
  await writeFile(
    `${artifacts}/home-axe.json`,
    JSON.stringify(axe.violations, null, 2),
  );
  expect(
    axe.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.setViewportSize({ width: 375, height: 844 });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open menu", exact: true }),
  ).toBeFocused();
  await page.goto("/articles?q=beauty");
  await expect(
    page.getByRole("button", { name: "Clear active search" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear active search" }).click();
  await expect(page).not.toHaveURL(/q=/);
  await login(page);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/admin/articles",
      "/admin/site-layout",
      "/admin/advertising/new",
    ]) {
      await page.goto(route);
      await expect(page.locator(".admin-page-heading h1")).toBeVisible();
      if (route.endsWith("/new"))
        await expect(
          page.getByLabel("Campaign name", { exact: true }),
        ).toBeVisible();
      await reflow(page);
      await page.screenshot({
        caret: "initial",
        path: `${artifacts}/${route.split("/").at(-1)}-${width}.png`,
      });
    }
  }
  expect(errors).toEqual([]);
});
test("campaign upload, draft isolation, in-page preview, publish, measurement, pause and conflict", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto("/admin/advertising/new");
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Local verification campaign");
  await page.getByLabel("Advertiser / organizer").fill("Local fixture");
  await page
    .getByLabel("Upload Main creative", { exact: true })
    .setInputFiles("/tmp/journal-section-fixture.png");
  await expect(page.getByText("Validating and storing…")).toHaveCount(0);
  await expect(page.getByText(/image\/png · 970/)).toBeVisible({
    timeout: 60000,
  });
  await page
    .getByLabel("Upload Mobile artwork", { exact: true })
    .setInputFiles("/tmp/journal-mobile-fixture.png");
  await expect(page.getByText(/image\/png · 300/)).toBeVisible({
    timeout: 60000,
  });
  await page
    .getByLabel("Alternative text", { exact: true })
    .fill("Local campaign test artwork");
  await page
    .getByLabel("HTTPS destination", { exact: true })
    .fill("https://example.test/campaign");
  await page.getByLabel("After Editorial feature", { exact: true }).check();
  await page.getByLabel(/I reviewed usage rights/).check();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page).toHaveURL(/advertising\/[a-f0-9-]{36}\?saved=draft$/);
  await expect(page.getByRole("status")).toContainText("Draft saved");
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  const publicPage = await context.newPage();
  await publicPage.goto("/");
  await expect(publicPage.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
  const preview = await context.newPage();
  await preview.goto(`/admin/advertising/preview?id=${id}`);
  await expect(preview.locator(`[data-campaign="${id}"]`)).toHaveCount(1);
  await preview.locator(`[data-campaign="${id}"]`).scrollIntoViewIfNeeded();
  await preview.waitForTimeout(1500);
  expect(
    (
      await sql`select count(*)::int as count from ad_events where campaign_id=${id}`
    )[0].count,
  ).toBe(0);
  await preview.close();
  await page
    .getByRole("button", { name: "Publish / Schedule", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Publish / Schedule", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Campaign published");
  await publicPage.bringToFront();
  await publicPage.goto("/");
  const ad = publicPage.locator(`[data-campaign="${id}"]`);
  await expect(ad).toHaveCount(1);
  await ad.scrollIntoViewIfNeeded();
  await expect
    .poll(
      async () =>
        (
          await sql`select count(*)::int as count from ad_events where campaign_id=${id} and event='viewable'`
        )[0].count,
    )
    .toBeGreaterThan(0);
  // Draft edit is separate from live data, and version mismatch must preserve user input.
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Unpublished changed name");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  const [row] = await sql`select data,draft from ad_campaigns where id=${id}`;
  expect(row.data.name).toBe("Local verification campaign");
  expect(row.draft.name).toBe("Unpublished changed name");
  await sql`update ad_campaigns set version=version+1 where id=${id}`;
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Conflict keeps this input");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Another editor" }),
  ).toBeVisible();
  await expect(page.getByLabel("Campaign name", { exact: true })).toHaveValue(
    "Conflict keeps this input",
  );
  page.on("dialog", (d) => d.accept());
  await page.reload();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("paused");
  await publicPage.reload();
  await expect(publicPage.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
  await publicPage.close();
});
test("private current-draft article preview and article list state", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles?q=beauty&status=published&sort=title");
  await expect(page.getByLabel("Title or author")).toHaveValue("beauty");
  await page
    .locator(".admin-article-table")
    .getByRole("link", { name: "Edit", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("link", { name: "Back to articles" }),
  ).toHaveAttribute("href", /q=beauty/);
  await page.goto("/admin/articles/create");
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Preview current draft", exact: true })
    .click();
  await expect(page.getByRole("alert").first()).toContainText(
    "required fields",
  );
});
