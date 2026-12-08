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
  throw new Error("Disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill("journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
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

test.beforeAll(async () => {
  await mkdir("test-results/editions-shelf", { recursive: true });
  await sql`insert into lookbook (id,file_url,file_name,file_size,issue_year,issue_month) values ('shelf-workspace-fixture','/shelf-fixture.pdf','LOCAL SHELF EDITION.pdf',800,2002,11)`;
  await sql`insert into issue_previews (source_url,cover_url,page_count,width,height) values ('/shelf-fixture.pdf','/images/journal-bg.webp',1,300,400)`;
});
test.afterAll(async () => {
  await sql`delete from issue_previews where source_url='/shelf-fixture.pdf'`;
  await sql`delete from lookbook where id='shelf-workspace-fixture'`;
  await sql.end();
});
test.beforeEach(async ({ page }) => {
  await page.route("**/shelf-fixture.pdf", (route) =>
    route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
});
for (const width of [320, 375, 768, 1024, 1440])
  test(`archive shelf and reader at ${width}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await login(page);
    await page.goto("/admin/lookbook");
    await page
      .getByRole("button", { name: /2002.*November.*Published/, exact: true })
      .click();
    await expect(page.locator("#edition-overview")).toContainText(
      "November 2002",
    );
    await expect(
      page.locator("canvas[data-rendered=true]").first(),
    ).toBeVisible();
    await page
      .getByRole("combobox", { name: "Filter year", exact: true })
      .click();
    await page.getByRole("option", { name: "2002", exact: true }).click();
    await expect(
      page.getByRole("button", {
        name: /2002.*November.*Published/,
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Open reader", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await page
      .getByRole("button", { name: "Remove edition", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Remove November 2002?", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page
      .locator(".edition-shelf-heading")
      .getByRole("button", { name: "Add edition", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Add magazine edition", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
      "hidden",
    );
    await page.screenshot({
      path: `test-results/editions-shelf/editions-${width}.png`,
      fullPage: true,
    });
    if (width === 375 || width === 1440) {
      const audit = await new AxeBuilder({ page }).analyze();
      expect(
        audit.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        ),
      ).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
test("upload validation leaves original edition and reader intact", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/lookbook");
  await page
    .getByRole("button", { name: /2002.*November.*Published/, exact: true })
    .click();
  await page.locator("#lookbook-file").setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a PDF"),
  });
  await expect(
    page.locator("#lookbook-upload-status").getByRole("alert"),
  ).toContainText("Choose a PDF file");
  await expect(page.locator(".edition-file-summary")).toContainText(
    "LOCAL SHELF EDITION.pdf",
  );
  expect(
    (
      await sql`select file_name from lookbook where id='shelf-workspace-fixture'`
    )[0].file_name,
  ).toBe("LOCAL SHELF EDITION.pdf");
});
