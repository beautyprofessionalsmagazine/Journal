import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";
import { mkdir } from "node:fs/promises";

const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
) {
  throw new Error(
    "An explicit disposable localhost _test database is required.",
  );
}
const sql = postgres(database, { max: 1 });
const ids = [
  "86000000-0000-4000-8000-000000000001",
  "86000000-0000-4000-8000-000000000002",
];
const directory = `test-results/public-locales/${process.env.JOURNAL_TEST_BROWSER === "webkit" ? "webkit" : "chrome"}`;
const source = "/locale-reader-fixture.pdf";
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>",
];
for (let page = 1; page <= 3; page++) {
  const stream = `BT /F1 18 Tf 30 300 Td (LOCAL TEST PAGE ${page}) Tj ET\n`;
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents ${page * 2 + 2} 0 R /Resources << /Font << /F1 9 0 R >> >> >>`,
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
  );
}
objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
let pdf = "%PDF-1.4\n";
const offsets: number[] = [];
for (const [index, object] of objects.entries()) {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
}
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n `).join("\n")}\ntrailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.locator('input[type="password"]').fill("journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}

test.beforeAll(async () => {
  await mkdir(directory, { recursive: true });
});
test.beforeEach(async ({ page }, info) => {
  if (info.title.includes("empty archive")) return;
  await sql`insert into lookbook (id, file_url, file_name, file_size, issue_year, issue_month) values ('locale-fix-edition', ${source}, 'Local edition.pdf', ${Buffer.byteLength(pdf)}, 2100, 12)`;
  await sql`insert into issue_previews (source_url, cover_url, page_count, width, height) values (${source}, '/images/journal-bg.webp', 3, 300, 400)`;
  await sql`insert into subscriptions (id, type, status, organization_name, organization_type, email, address_line1, city, state, zip_code) values (${ids[0]},'salon','active','Locale fixture salon','salon','locale-salon@example.invalid','123 Fixture Street','Los Angeles','CA','90001'),(${ids[1]},'school','active','Locale fixture school','beauty_school','locale-school@example.invalid','456 Fixture Street','New York','NY','10001')`;
  await page.route(`**${source}`, (route) =>
    route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
});
test.afterEach(async () => {
  await sql`delete from subscriptions where id in (${ids[0]},${ids[1]})`;
  await sql`delete from issue_previews where source_url=${source}`;
  await sql`delete from lookbook where id='locale-fix-edition'`;
});
test.afterAll(async () => {
  await sql.end();
});

test("empty archive states availability without a production promise", async ({
  page,
}) => {
  const [{ count }] = await sql`select count(*)::int as count from lookbook`;
  test.skip(
    count > 0,
    "Another test owns editions in this disposable database.",
  );
  await page.goto("/lookbook");
  await expect(
    page.getByRole("heading", { name: "No editions are available yet." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read the latest stories" }),
  ).toHaveAttribute("href", "/articles");
  await expect(page.locator("main")).not.toContainText(
    /in production|Return soon/,
  );
});

for (const width of [320, 1440]) {
  test(`public reader labels, navigation and download at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    if (width === 1440) {
      await page.goto("/subscribe");
      await expect(
        page.getByRole("link", { name: "See the current issue", exact: true }),
      ).toHaveAttribute("href", "/current-issue");
    }
    await page.goto("/current-issue");
    await page
      .getByRole("button", { name: "Read the issue", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "December 2100 PDF reader",
    });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.locator('canvas[data-rendered="true"]').first(),
    ).toBeVisible();
    await expect(dialog).not.toContainText(/[А-Яа-яЁё]/);
    const next = dialog.getByRole("button", {
      name: width < 640 ? "Next page" : "Next spread",
      exact: true,
    });
    await expect(dialog).toContainText(
      width < 640 ? "Page 1 of 3" : "Pages 1–2 of 3",
    );
    await next.click();
    await expect(dialog).toContainText(
      width < 640 ? "Page 2 of 3" : "Page 3 of 3",
    );
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText("Page 3 of 3");
    await expect(next).toBeDisabled();
    await dialog.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect(dialog).toContainText("125%");
    await expect(
      dialog.getByRole("link", {
        name: "Download Local edition.pdf",
        exact: true,
      }),
    ).toHaveAttribute("href", source);
    await fits(page);
    await page.screenshot({ path: `${directory}/reader-${width}.png` });
    await dialog
      .getByRole("button", { name: "Close reader", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
  });
}

test("public reader error offers an English original-file recovery", async ({
  page,
}) => {
  await page.unroute(`**${source}`);
  await page.route(`**${source}`, (route) =>
    route.fulfill({
      contentType: "application/pdf",
      body: "invalid local PDF",
    }),
  );
  await page.goto("/lookbook");
  await page
    .getByRole("button", { name: "Read the issue", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "December 2100 PDF reader" });
  await expect(dialog).toContainText("The preview could not be opened.");
  await expect(dialog).toContainText(
    "Open the original PDF or refresh the page.",
  );
  await expect(
    dialog.getByRole("link", { name: "Open original PDF", exact: true }),
  ).toHaveAttribute("href", source);
  await expect(dialog).not.toContainText(/[А-Яа-яЁё]/);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("public map search, keyboard state selection, counts and reset stay English", async ({
  page,
}) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/where-to-find");
    const search = page.getByRole("searchbox", {
      name: "State, city, or ZIP Code",
      exact: true,
    });
    await expect(search).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/[А-Яа-яЁё]/);
    await expect(page.locator("#location-" + ids[0])).toContainText(
      "Salon · Official Distribution Partner",
    );
    await search.fill("10001");
    await expect(page.locator("#location-" + ids[1])).toBeVisible();
    await expect(page.locator("#location-" + ids[0])).toHaveCount(0);
    await page
      .getByRole("button", { name: "Clear search", exact: true })
      .click();
    const california = page.getByRole("button", {
      name: "California: 1 location",
      exact: true,
    });
    await california.focus();
    await page.keyboard.press("Enter");
    await expect(california).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#location-" + ids[1])).toHaveCount(0);
    await search.fill("No matching city");
    await expect(
      page.getByRole("heading", { name: "No locations found", exact: true }),
    ).toBeVisible();
    await expect(page.locator("main")).toContainText(
      "Try another state, city, or ZIP Code.",
    );
    await page
      .getByRole("button", { name: "Reset search", exact: true })
      .click();
    await expect(search).toHaveValue("");
    await expect(page.locator("#location-" + ids[0])).toBeVisible();
    await expect(page.locator("#location-" + ids[1])).toBeVisible();
    await fits(page);
    expect(
      await page
        .locator("main")
        .evaluate((element) => getComputedStyle(element).backgroundColor),
    ).toBe("rgb(251, 247, 244)");
    await page.screenshot({
      path: `${directory}/map-${width}.png`,
      fullPage: true,
    });
  }
});

test("admin reader and map retain Russian operational controls", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/lookbook");
  await page
    .getByRole("button", {
      name: "Открыть выпуск: December 2100 2100",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Предыдущий разворот", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "На весь экран", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/distributors");
  await page
    .getByRole("button", { name: "Карта: предпросмотр", exact: true })
    .click();
  await expect(
    page.getByRole("searchbox", {
      name: "Штат, город или почтовый индекс",
      exact: true,
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
});
