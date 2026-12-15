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
  test(`masthead overlays the opening surface after navigation at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const header = page.locator(".journal-masthead .site-header");
    for (const [route, surface, content] of [
      ["/lookbook", ".r1-track-wrap", ".r1-track"],
      ["/about", ".about-doorway > img", ".about-doorway h1"],
      ["/subscribe", "main > section:first-child", "main h1"],
    ]) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.locator(`.menu-panel a[href="${route}"]`).click();
      await expect(page.locator(surface)).toBeVisible();
      const box = (await header.boundingBox())!;
      expect((await page.locator(surface).boundingBox())!.y, route).toBeCloseTo(box.y, 0);
      expect((await page.locator(content).boundingBox())!.y).toBeGreaterThanOrEqual(
        box.y + box.height,
      );
    }
    await page.goto("/about");
    await header.locator(".logo-link").click();
    await expect(page.locator(".editorial-home")).toBeVisible();
    await expect(page.locator("#main-content main")).toHaveCSS("padding-top", "0px");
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
    const info = tile.locator(".magazine-issue-details");
    const open = tile.locator(".magazine-open");
    await page.mouse.move(0, 0);
    await expect(open).toHaveCSS("opacity", "0");
    await expect(info).toHaveCSS("opacity", "0");
    const before = await tile.boundingBox();
    await tile.hover();
    await expect(info).toHaveCSS("opacity", "1");
    await expect(info.locator("svg")).toHaveCount(3);
    await expect(open).toHaveCSS("opacity", "1");
    await expect(open).toHaveCSS("box-shadow", /inset/);
    const cover = (await tile.locator("img").boundingBox())!;
    const icon = (await open.locator("svg").boundingBox())!;
    expect((await info.boundingBox())!.y).toBeGreaterThanOrEqual(
      cover.y + cover.height,
    );
    for (const [axis, dimension] of [
      ["x", "width"],
      ["y", "height"],
    ] as const) {
      expect(icon[axis] + icon[dimension] / 2).toBeCloseTo(
        cover[axis] + cover[dimension] / 2,
        0,
      );
    }
    expect((await tile.boundingBox())!.height).toBe(before!.height);
    await page.mouse.move(0, 0);
    await page.locator(".magazine-upload-tile").focus();
    await page.keyboard.press("Tab");
    await expect(tile).toBeFocused();
    await expect(info).toHaveCSS("opacity", "1");
    await expect(open).toHaveCSS("opacity", "1");
    await tile.locator(".magazine-cover").click();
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
    const printColor = await page
      .locator(".print-band")
      .evaluate((band) => getComputedStyle(band).backgroundColor);
    const timeline = page.locator(".r1-track-wrap");
    await expect(timeline).toHaveCSS("background-color", printColor);
    const masthead = (await page.locator(".journal-masthead .site-header").boundingBox())!;
    expect((await timeline.boundingBox())!.y).toBeCloseTo(masthead.y, 0);
    await expect(timeline).toHaveCSS("padding-top", `${masthead.height}px`);
    const banner = page.locator(".site-page > .ad-top");
    if (await banner.count()) {
      await expect(banner).toHaveCSS("background-image", /linear-gradient/);
    }
    await expect(page.locator(".issue-archive")).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)",
    );
    await expect(page.locator(".salon")).toHaveCSS(
      "background-color",
      "rgb(244, 238, 230)",
    );
    await expect(page.locator(".salon-stage")).toHaveCSS(
      "background-image",
      /radial-gradient/,
    );
    const download = page.waitForEvent("download");
    await page.locator(".facts a[download] svg").click();
    expect((await download).suggestedFilename()).toBe(
      "LOCAL SHELF EDITION.pdf",
    );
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

test("a pending PDF and date can change before and after publication", async ({
  page,
}) => {
  const base = "https://shelf-test.public.blob.vercel-storage.com/lookbook/";
  const files = ["first.pdf", "second.pdf", "third.pdf"];
  let uploaded = 0;
  await page.route("**/api/lookbook/upload", (route) =>
    route.fulfill({ json: { clientToken: "vercel_blob_client_review_token" } }),
  );
  await page.route("https://vercel.com/api/blob/**", (route) => {
    const pathname = files[uploaded++];
    return route.fulfill({
      json: {
        url: base + pathname,
        downloadUrl: base + pathname + "?download=1",
        pathname,
        contentType: "application/pdf",
        contentDisposition: "inline",
      },
    });
  });
  await page.route(base + "*", (route) =>
    route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
  // The first URL is also referenced by an existing issue. Discarding the
  // superseded upload must never send a storage delete for this shared PDF.
  await sql`insert into magazine_issues (title,issued_on,file_url,file_name,file_size)
    values ('Shared fixture','2002-09-12',${base + files[0]},'first.pdf',800)`;
  try {
    for (const name of files) {
      await sql`insert into issue_previews (source_url,cover_url,page_count,width,height)
        values (${base + name},'/images/velvet/beauty-512.webp',4,300,400)`;
    }
    await login(page);
    await page.goto("/admin/lookbook");
    await page.locator(".magazine-upload-tile").click();
    const date = page.locator("#issue-date");
    const input = page.locator('input[accept="application/pdf"]');
    const replace = page.getByRole("button", { name: /Заменить PDF/ });
    const uploadFile = async (name: string) => {
      const file = {
        name,
        mimeType: "application/pdf",
        buffer: Buffer.from(pdf),
      };
      if (uploaded) {
        const chooser = page.waitForEvent("filechooser");
        await replace.click();
        await (await chooser).setFiles(file);
      } else {
        await input.setInputFiles(file);
      }
      await expect(page.locator(".magazine-file-info")).toContainText(name);
      await expect(replace).toBeEnabled();
      await expect(date).toBeEditable();
    };
    await uploadFile(files[0]);
    await date.fill("2002-10-15");
    await page.locator("#issue-title").fill("Edited shelf fixture");
    await input.setInputFiles({
      name: "invalid.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("invalid"),
    });
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      "Выберите PDF",
    );
    await expect(page.locator(".magazine-file-info")).toContainText(files[0]);
    await uploadFile(files[1]);
    await expect(date).toHaveValue("2002-10-15");
    await expect(page.locator("#issue-title")).toHaveValue(
      "Edited shelf fixture",
    );
    await page.getByRole("button", { name: "Опубликовать" }).click();
    await expect(
      page
        .locator(".magazine-cover-button")
        .filter({ hasText: "Edited shelf fixture" }),
    ).toContainText("15.10.2002");
    const [issue] =
      await sql`select id from magazine_issues where file_url=${base + files[1]}`;
    await uploadFile(files[2]);
    await date.fill("2003-01-02");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(
      page
        .locator(".magazine-cover-button")
        .filter({ hasText: "Edited shelf fixture" }),
    ).toContainText("02.01.2003");
    await page.reload();
    await page
      .locator(".magazine-cover-button")
      .filter({ hasText: "Edited shelf fixture" })
      .click();
    await expect(date).toHaveValue("2003-01-02");
    await expect(page.locator(".magazine-file-info")).toContainText(files[2]);
    await page.goto("/lookbook?issue=" + issue.id);
    await expect(page.locator(".facts a[download]")).toHaveAttribute(
      "href",
      base + files[2] + "?download=1",
    );
    await expect(page.locator(".facts")).toContainText("January 2, 2003");
  } finally {
    await sql`delete from magazine_issues where file_url like ${base + "%"}`;
    await sql`delete from issue_previews where source_url like ${base + "%"}`;
  }
});
