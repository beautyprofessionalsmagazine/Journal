import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
import { mkdir, writeFile } from "node:fs/promises";

const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Explicit disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
const ids = [
  "83000000-0000-4000-8000-000000000001",
  "83000000-0000-4000-8000-000000000002",
  "83000000-0000-4000-8000-000000000003",
];
const artifactRoot = "test-results/dashboard-workspaces";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
test.beforeAll(async () => {
  await mkdir(artifactRoot, { recursive: true });
  await sql`insert into lookbook (id,file_url,file_name,file_size,issue_year,issue_month) values ('dashboard-workspace-fixture','/dashboard-fixture.pdf','LOCAL TEST EDITION.pdf',800,2001,12) on conflict do nothing`;
  await sql`insert into issue_previews (source_url,cover_url,page_count,width,height) values ('/dashboard-fixture.pdf','/images/journal-bg.webp',1,300,400) on conflict do nothing`;
  for (let i = 0; i < ids.length; i++)
    await sql`insert into subscriptions (id,type,status,first_name,last_name,email,organization_name,contact_person,organization_type,address_line1,city,state,zip_code,copies) values (${ids[i]},${i === 0 ? "individual" : "salon"},${i === 2 ? "pending" : "active"},'Local','Reader',${`dashboard-${i}@example.invalid`},${i === 0 ? null : `Local test partner ${i}`},'Local test contact',${i === 0 ? null : "salon"},'123 Test Street','Los Angeles','CA','90001',${i === 0 ? null : 5}) on conflict (id) do nothing`;
  await sql`insert into articles (id,title,slug,category,author,description,tags,status,content_json) values (${ids[0]},'Local content review fixture','local-dashboard-review','Beauty','Local test editor','Local-only review fixture',${["local-review"]},'draft',${sql.json({ type: "doc", content: [{ type: "image", attrs: { src: "/images/journal-bg.webp", alt: "" } }] })}) on conflict (id) do nothing`;
});
// A valid one-page PDF is fulfilled locally; no external media or uploads are used.
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  "<< /Length 46 >>\nstream\nBT /F1 18 Tf 30 300 Td (LOCAL TEST EDITION) Tj ET\nendstream",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];
let pdf = "%PDF-1.4\n";
const offsets = [0];
for (const [i, object] of objects.entries()) {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
}
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
  .slice(1)
  .map((n) => `${String(n).padStart(10, "0")} 00000 n `)
  .join("\n")}\ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
test.beforeEach(async ({ page }) => {
  await page.route("**/dashboard-fixture.pdf", (route) =>
    route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
});
test.afterAll(async () => {
  await sql`delete from issue_previews where source_url = '/dashboard-fixture.pdf'`;
  await sql`delete from lookbook where id = 'dashboard-workspace-fixture'`;
  await sql`delete from subscriptions where id in ${sql(ids)}`;
  await sql`delete from articles where id = ${ids[0]}`;
  await sql.end();
});

for (const width of [320, 375, 768, 1024, 1440])
  test(`remaining dashboards reflow at ${width}px`, async ({ page }) => {
    test.setTimeout(240000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await login(page);
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "",
      "analytics",
      "content-review",
      "subscriptions",
      "distributors",
      "site-layout",
      "lookbook",
    ]) {
      await page.goto(`/admin/${route}`);
      await expect(page.locator(".admin-page-heading h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (route === "lookbook")
        await expect(
          page.locator("canvas[data-rendered=true]").first(),
        ).toBeVisible();
      if (route === "site-layout" && width >= 1200)
        await expect(
          page
            .frameLocator('iframe[title="Saved homepage draft"]')
            .locator(".editorial-home"),
        ).toBeVisible();
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
        route,
      ).toBeLessThanOrEqual(1);
      await page.addStyleTag({ content: "nextjs-portal { display: none; }" });
      await page.screenshot({
        path: `${artifactRoot}/${route || "overview"}-${width}.png`,
        fullPage: true,
      });
      if (width === 375 || width === 1440) {
        const audit = await new AxeBuilder({ page })
          .disableRules(["frame-tested"])
          .analyze();
        await writeFile(
          `${artifactRoot}/${route || "overview"}-${width}-axe.json`,
          JSON.stringify(audit.violations, null, 2),
        );
        expect(
          audit.violations.filter((v) =>
            ["serious", "critical"].includes(v.impact || ""),
          ),
          route,
        ).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });

test("collection filters preserve search and channel, with honest empty results", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/subscriptions?channel=physical&status=pending");
  await page.getByLabel("Find a subscriber").fill("Local test partner");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/channel=physical/);
  await expect(page).toHaveURL(/status=pending/);
  await expect(
    page.locator(".workspace-table-scroll:visible tbody tr"),
  ).toHaveCount(1);
  await page.getByRole("link", { name: /^Active 1$/ }).click();
  await expect(page).toHaveURL(/q=Local/);
  await expect(page).toHaveURL(/channel=physical/);
  await page.getByLabel("Find a subscriber").fill("no-matching-fixture");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No matching print subscriptions" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Clear filters", exact: true }).click();
  await expect(page.getByLabel("Find a subscriber")).toHaveValue("");
  await expect(page).toHaveURL(/channel=physical/);
  await page.goto("/admin/distributors?visibility=published&q=Local");
  await expect(
    page.locator(".workspace-table-scroll:visible tbody tr"),
  ).toHaveCount(1);
  await page.getByRole("link", { name: /^Needs review 1$/ }).click();
  await expect(page).toHaveURL(/q=Local/);
  await expect(
    page.locator(".workspace-table-scroll:visible tbody tr"),
  ).toHaveCount(1);
});

test("review disclosures, layout selection, dirty navigation and modal keyboard recovery", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/content-review");
  await page
    .locator(".workspace-review summary")
    .filter({ hasText: "Local content review fixture" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Image purpose requires review" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Review in editor" }),
  ).toHaveAttribute("href", `/admin/articles/${ids[0]}/edit`);
  await page.goto("/admin/site-layout");
  const second = page.locator(".section-select").nth(1);
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Section heading", { exact: true })
    .fill("Unsaved local heading");
  await expect(
    page.getByRole("button", { name: "Save draft", exact: true }),
  ).toBeEnabled();
  await page
    .locator(".admin-desktop-nav")
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByLabel("Section heading", { exact: true })).toHaveValue(
    "Unsaved local heading",
  );
  await page
    .locator(".admin-desktop-nav")
    .getByRole("link", { name: "Distributors", exact: true })
    .click();
  await page.getByRole("button", { name: "Discard and leave" }).click();
  await page.getByRole("button", { name: "Add distributor" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add distributor" }),
  ).toBeFocused();
});
