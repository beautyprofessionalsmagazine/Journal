import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";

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
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  // Let the dashboard finish its session check before leaving it. WebKit
  // reports interrupted fetches as access-control errors on navigation.
  const session = page.waitForResponse("**/api/admin/session");
  await page.getByRole("button", { name: /Войти/i }).click();
  const response = await session;
  expect(response.ok()).toBe(true);
  await expect(page).toHaveURL(/\/admin$/);
}
// A four-page PDF is fulfilled locally; no external media or uploads are used.
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R 6 0 R 7 0 R 8 0 R] /Count 4 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  "<< /Length 46 >>\nstream\nBT /F1 18 Tf 30 300 Td (LOCAL TEST EDITION) Tj ET\nendstream",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];
objects.push(objects[2], objects[2], objects[2]);
let pdf = "%PDF-1.4\n";
const offsets = [0];
for (const [i, object] of objects.entries()) {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
}
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 9\n0000000000 65535 f \n${offsets
  .slice(1)
  .map((n) => `${String(n).padStart(10, "0")} 00000 n `)
  .join("\n")}\ntrailer << /Size 9 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

test.beforeAll(async () => {
  await sql`insert into lookbook (id,file_url,file_name,file_size,issue_year,issue_month) values ('shelf-workspace-fixture','/shelf-fixture.pdf','LOCAL SHELF EDITION.pdf',800,2002,11)`;
  await sql`insert into lookbook (id,file_url,file_name,file_size,issue_year,issue_month) values ('shelf-earlier-fixture','/shelf-fixture.pdf','EARLIER.pdf',800,2002,9)`;
  await sql`insert into issue_previews (source_url,cover_url,page_count,width,height) values ('/shelf-fixture.pdf','/images/velvet/beauty-512.webp',4,300,400)`;
});
test.afterAll(async () => {
  await sql`delete from issue_previews where source_url='/shelf-fixture.pdf'`;
  await sql`delete from lookbook where id in ('shelf-workspace-fixture','shelf-earlier-fixture')`;
  await sql.end();
});
test.beforeEach(async ({ page }) => {
  await page.route("**/shelf-fixture.pdf*", (route) =>
    route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
});
for (const width of [320, 375, 768, 1024, 1440])
  test(`archive shelf and reader at ${width}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await login(page);
    await page.goto("/admin/lookbook");
    const tile = page
      .locator(".magazine-cover-button")
      .filter({ hasText: "November 2002" });
    await tile.click();
    await expect(page.locator(".salon-book canvas")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Заменить обложку" }),
    ).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".salon-book .paper canvas")).toHaveCount(2);
    await page.getByRole("button", { name: "Удалить выпуск" }).click();
    await expect(
      page.getByRole("dialog", { name: "Удалить выпуск?" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".salon-book")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".salon-book")).not.toBeVisible();
    await page.getByRole("combobox", { name: "Год выпуска" }).click();
    await page.getByRole("option", { name: "2002", exact: true }).click();
    await expect(tile).toBeVisible();
    await page.locator(".magazine-upload-tile").click();
    await expect(
      page.getByRole("dialog", { name: "Новый выпуск" }),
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

    if (width === 375 || width === 1440) {
      const audit = await new AxeBuilder({ page }).analyze();
      expect(
        audit.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        ),
      ).toEqual([]);
    }
    await page.goto("/lookbook?year=2002&month=11");
    const selected = page.locator(
      "nav[aria-label='Issue timeline'] [aria-current='page']",
    );
    await expect(selected).toHaveAccessibleName(/November 2002/);
    await expect(page.locator(".r1-slot.empty .m")).toHaveText("Oct");
    await expect(page.locator(".r1-head, .r1-top")).toHaveCount(0);
    const printColor = await page.locator(".print-band").evaluate(
      (band) => getComputedStyle(band).backgroundColor,
    );
    await expect(page.locator(".salon-stage")).toHaveCSS("background-color", printColor);
    const download = page.waitForEvent("download");
    await page.locator(".facts a[download] svg").click();
    expect((await download).suggestedFilename()).toBe("LOCAL SHELF EDITION.pdf");
    await expect(
      page.locator(".salon[data-page='1'] .paper canvas"),
    ).toBeVisible();
    await page.locator(".salon-nav button").nth(2).click();
    const faces = page.locator(".salon[data-page='2'] .paper");
    await expect(faces).toHaveCount(2);
    const [left, right] = await faces.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()),
    );
    expect(Math.abs(left.right - right.left)).toBeLessThan(1);
    await page.keyboard.press("ArrowRight");
    await expect(
      page.locator(".salon[data-page='4'] .paper canvas"),
    ).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page).toHaveURL(/#page=2$/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  });
test("upload validation leaves original edition and reader intact", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/lookbook");
  await page
    .locator(".magazine-cover-button")
    .filter({ hasText: "November 2002" })
    .click();
  await page.locator('input[accept="application/pdf"]').setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a PDF"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "Выберите PDF" }),
  ).toBeVisible();
  await expect(page.locator(".magazine-file-info")).toContainText(
    "LOCAL SHELF EDITION.pdf",
  );
  await expect(page.locator(".salon-book canvas")).toBeVisible();
  expect(
    (
      await sql`select file_name from lookbook where id='shelf-workspace-fixture'`
    )[0].file_name,
  ).toBe("LOCAL SHELF EDITION.pdf");
});
