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
  throw new Error("Disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
const id = "93000000-0000-4000-8000-000000000001",
  issueId = "93000000-0000-4000-8000-000000000002",
  issueId2 = "93000000-0000-4000-8000-000000000003";
const artifact = "test-results/dashboard-refinement";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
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
  await mkdir(artifact, { recursive: true });
  await sql`insert into articles(id,title,slug,category,author,description,cover_image,status,published_at,content_json,views) values(${id},'Refinement test article','refinement-test-article','Beauty','Local review editor','Local fixture only.',${sql.json({ src: "/images/journal-bg.webp", alt: "Local fixture cover" })},'published','2025-06-01T12:00:00Z',${sql.json({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Local article used for workflow verification." }] }] })},23) on conflict(id) do update set updated_at=now(),cover_image=excluded.cover_image,manual_views=0,view_count_mode='actual'`;
  for (const [key, date, title] of [
    [issueId, "2001-03-02", "Local issue one"],
    [issueId2, "2001-03-20", "Local issue two"],
  ])
    await sql`insert into magazine_issues(id,title,issued_on,file_url,file_name,file_size) values(${key},${title},${date},'/refinement-fixture.pdf','LOCAL TEST.pdf',800) on conflict(id) do nothing`;
  await sql`insert into issue_previews(source_url,cover_url,page_count,width,height) values('/refinement-fixture.pdf','/images/journal-bg.webp',1,300,400) on conflict do nothing`;
});
test.afterAll(async () => {
  await sql.end();
});

test("inline views, clickable rows and private preview preserve editorial fields", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles?q=Refinement");
  const row = page.locator("tbody tr").first();
  await row
    .getByRole("button", { name: "Задать просмотры", exact: true })
    .click();
  await row.getByLabel("Заданные просмотры", { exact: true }).fill("4321");
  await row.getByLabel("Заданные просмотры", { exact: true }).press("Enter");
  await expect(
    row.getByRole("radio", { name: "Использовать заданные просмотры" }),
  ).toBeChecked();
  await expect
    .poll(async () => {
      const [r] =
        await sql`select manual_views,view_count_mode from articles where id=${id}`;
      return [Number(r.manual_views), r.view_count_mode];
    })
    .toEqual([4321, "manual"]);
  await row
    .getByRole("radio", { name: "Использовать измеренные просмотры" })
    .check();
  await expect(
    row.getByRole("radio", { name: "Использовать измеренные просмотры" }),
  ).toBeChecked();
  await row
    .getByRole("button", { name: "Предпросмотр: Refinement test article" })
    .click();
  const modal = page.getByRole("dialog", { name: "Предпросмотр", exact: true });
  await expect(modal).toBeVisible();
  await expect(modal.locator("iframe")).toBeVisible();
  await expect(
    page
      .frameLocator("dialog[open] iframe")
      .getByRole("heading", { name: "Refinement test article", exact: true }),
  ).toBeVisible();
  await modal.getByRole("button", { name: "Телефон", exact: true }).click();
  await modal.getByRole("combobox", { name: "Страница предпросмотра" }).click();
  await page.getByRole("option", { name: "Главная", exact: true }).click();
  await expect(modal.locator("iframe")).toHaveAttribute("src", /context=home/);
  await page.keyboard.press("Escape");
  await expect(modal).not.toBeVisible();
  await row.locator("td").nth(1).click();
  await expect(page).toHaveURL(new RegExp(`/admin/articles/${id}/edit`));
  const bodyToggle = page.getByRole("button", { name: /Текст статьи/ }).last();
  await bodyToggle.click();
  await expect(page.locator(".tiptap")).toBeHidden();
  await bodyToggle.click();
  await expect(page.locator(".tiptap")).toBeVisible();
  const [record] =
    await sql`select slug,author,published_at,content_json from articles where id=${id}`;
  expect(record.slug).toBe("refinement-test-article");
  expect(record.author).toBe("Local review editor");
  expect(new Date(record.published_at).toISOString()).toBe(
    "2025-06-01T12:00:00.000Z",
  );
  expect(record.content_json.content[0].content[0].text).toBe(
    "Local article used for workflow verification.",
  );
});

test("Atlas crop groups, individual override and cover-only persistence", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles?q=Refinement");
  await page
    .getByRole("button", {
      name: "Кадрировать: Refinement test article",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Кадрирование обложки",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".crop-atlas-bases button")).toHaveCount(2);
  await expect(dialog.locator(".cover-cropper-media")).toBeVisible();
  await dialog.getByRole("slider", { name: /Масштаб/ }).fill("1.3");
  await dialog.getByRole("button", { name: /Отдельные размещения/ }).click();
  await dialog
    .locator(".crop-atlas-placements")
    .getByRole("button", { name: /Карточка статьи/ })
    .click();
  await dialog.getByRole("checkbox", { name: "Настроить отдельно" }).check();
  await dialog.getByRole("slider", { name: /Масштаб/ }).fill("1.6");
  await dialog.getByRole("button", { name: "Применить", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  const save = page.getByRole("button", {
    name: "Сохранить обложку",
    exact: true,
  });
  await save.click();
  await expect(
    page.getByRole("dialog", { name: "Обложка статьи", exact: true }),
  ).not.toBeVisible({ timeout: 15000 });
  const [row] =
    await sql`select cover_image,author,published_at from articles where id=${id}`;
  expect(row.cover_image.settings.cropGroups.landscape.zoom).toBeCloseTo(1.3);
  expect(row.cover_image.settings.cropOverrides).toContain("storyCard");
  expect(row.cover_image.settings.crops.storyCard.zoom).toBeCloseTo(1.6);
  expect(Object.keys(row.cover_image.settings.generatedImages)).toHaveLength(5);
  expect(row.author).toBe("Local review editor");
  await page.screenshot({
    path: `${artifact}/articles-after-crop.png`,
    fullPage: true,
  });
});

test("category color and subcategory settings save without rewriting articles", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles/categories");
  await page.getByRole("button", { name: /^Beauty/ }).click();
  await page.getByRole("button", { name: "Цвет #395d85", exact: true }).click();
  await page
    .getByLabel("Подкатегории", { exact: true })
    .fill("Local review topic");
  await page.getByRole("button", { name: "Добавить подкатегорию" }).click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Сохранено");
  const [r] =
    await sql`select color,subcategories from journal_category_settings where name='Beauty'`;
  expect(r.color).toBe("#395d85");
  expect(r.subcategories).toContain("Local review topic");
});

test("layout library, real default copy and named reusable preset", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/site-layout");
  await expect(
    page.getByLabel("Заголовок раздела", { exact: true }),
  ).toHaveValue("The People Shaping Beauty");
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "The People Shaping Beauty", exact: true })).toBeVisible();
  await page.getByLabel("Заголовок раздела", { exact: true }).fill("Local live preview");
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Local live preview", exact: true })).toBeVisible();
  await page.getByLabel("Заголовок раздела", { exact: true }).fill("The People Shaping Beauty");
  await page
    .getByRole("button", { name: "Добавить раздел", exact: true })
    .click();
  const library = page
    .getByRole("dialog")
    .filter({ has: page.locator(".composer-library") });
  await expect(library).toBeVisible();
  await library.getByRole("button", { name: /Последние статьи/ }).click();
  await library.getByRole("button", { name: /Чередующийся разворот/ }).click();
  await library
    .getByRole("button", { name: "Вставить раздел", exact: true })
    .click();
  await expect(library).not.toBeVisible();
  await page
    .getByRole("button", { name: "Сохранить макет…", exact: true })
    .click();
  const save = page.getByRole("dialog", {
    name: "Сохранить макет",
    exact: true,
  });
  await save.getByLabel("Название макета").fill("Local reusable composition");
  await save.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(save).not.toBeVisible();
  await expect
    .poll(async () => {
      const [r] =
        await sql`select count(*)::int as n from site_layout_presets where name='Local reusable composition'`;
      return r.n;
    })
    .toBeGreaterThan(0);
  await page.screenshot({
    path: `${artifact}/layout-preset.png`,
    fullPage: true,
  });
});

test("magazine supports separate issues in the same month and validates uploads", async ({
  page,
}) => {
  // A real one-page PDF is served locally without writing to production storage.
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
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n => `${String(n).padStart(10, "0")} 00000 n `).join("\n")}\ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  await page.route("**/refinement-fixture.pdf", route => route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }));
  await login(page);
  await page.goto("/admin/lookbook");
  await expect(
    page.getByRole("button", {
      name: /^Открыть выпуск: Local issue one/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: /^Открыть выпуск: Local issue two/,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Загрузить выпуск", exact: false })
    .click();
  let modal = page.getByRole("dialog", { name: "Новый выпуск", exact: true });
  await expect(modal.getByLabel("Дата выпуска")).toHaveAttribute(
    "type",
    "date",
  );
  await modal
    .locator("input[type=file]")
    .setInputFiles({
      name: "invalid.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not a pdf"),
    });
  await expect(modal.getByRole("alert")).toContainText("Выберите PDF");
  await page.keyboard.press("Escape");
  await expect(modal).not.toBeVisible();
  await page
    .getByRole("button", {
      name: /^Открыть выпуск: Local issue one/,
    })
    .click();
  modal = page.getByRole("dialog", { name: "Local issue one", exact: true });
  await expect(modal.getByLabel("Дата выпуска")).toHaveValue("2001-03-02");
  await expect(modal.locator("canvas").first()).toBeVisible();
  await expect.poll(() => modal.locator("canvas").first().evaluate(canvas => (canvas as HTMLCanvasElement).width)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});

test("campaign page targeting and actual category preview", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/advertising/81000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: "Все страницы", exact: true }).click();
  await page.getByRole("button", { name: "На сайте", exact: true }).click();
  const modal = page.getByRole("dialog", {
    name: "Предпросмотр кампании",
    exact: true,
  });
  await expect(modal).toBeVisible();
  await modal.getByRole("combobox", { name: "Страница предпросмотра" }).click();
  await page.getByRole("option", { name: "Категория", exact: true }).click();
  await expect(modal.locator("iframe")).toHaveAttribute("src", /page=category/);
  await expect(
    page
      .frameLocator("dialog[open] iframe")
      .getByText("Кампания показана на странице.", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const [r] =
    await sql`select draft from ad_campaigns where id='81000000-0000-4000-8000-000000000001'`;
  expect(r.draft.pages.sort()).toEqual(["article", "category", "home"]);
  expect(r.draft.slots).toEqual([]);
});

test("real page measurements deduplicate and private previews do not emit", async ({
  page,
}) => {
  const ids = new Set<string>();
  page.on("request", (r) => {
    if (r.url().includes("/api/analytics/events")) {
      const b = r.postDataJSON();
      if (b?.id) ids.add(b.id);
    }
  });
  await page.goto("/articles/refinement-test-article");
  await expect(
    page.getByRole("heading", { name: "Refinement test article", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(11000);
  await expect
    .poll(async () => {
      const rows =
        await sql`select active_ms from journal_page_visits where id=any(${[...ids]})`;
      return rows.some((r) => r.active_ms > 0);
    })
    .toBe(true);
  expect(ids.size).toBe(1);
  const [row] =
    await sql`select count(*)::int as n from journal_page_visits where id=any(${[...ids]})`;
  expect(row.n).toBe(1);
  await login(page);
  await page.goto(`/admin/articles/${id}/preview`);
  await page.waitForTimeout(500);
  expect(ids.size).toBe(1);
  const forbidden = await page.request.post("/api/analytics/events", {
    data: {
      id: crypto.randomUUID(),
      token: "invalid",
      device: "desktop",
      activeMs: 0,
    },
    headers: { "x-article-view": "1" },
  });
  expect(forbidden.status()).toBe(403);
});

for (const width of [320, 375, 768, 1024, 1440])
  test(`dashboard reflow and keyboard-accessible dialogs at ${width}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    await login(page);
    for (const [name, path] of [
      ["overview", "/admin"],
      ["articles", "/admin/articles"],
      ["editor", `/admin/articles/${id}/edit`],
      ["categories", "/admin/articles/categories"],
      ["layout", "/admin/site-layout"],
      ["magazine", "/admin/lookbook"],
      ["subscriptions", "/admin/subscriptions"],
      ["digital", "/admin/subscriptions?channel=digital"],
      ["distributors", "/admin/distributors"],
      ["ads", "/admin/advertising?tab=placements"],
      ["analytics", "/admin/analytics"],
    ]) {
      await page.goto(path);
      await page.locator("h1").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      if (name === "layout") {
        const tabs = page.locator(".composer-mobile-tabs");
        const compact = await tabs.isVisible();
        if (compact) await tabs.getByRole("button", { name: "Предпросмотр", exact: true }).click();
        await page.frameLocator("iframe").locator("h1").waitFor({ state: "visible", timeout: 15000 });
        await fits(page);
        if (compact) {
          await page.screenshot({ path: `${artifact}/layout-preview-${width}.png`, fullPage: true });
          await tabs.getByRole("button", { name: "Разделы", exact: true }).click();
        }
      }
      await fits(page);
      await page.screenshot({
        path: `${artifact}/${name}-${width}.png`,
        fullPage: true,
      });
      if ([375, 1440].includes(width)) {
        const audit = await new AxeBuilder({ page })
          .exclude("nextjs-portal")
          .analyze();
        await writeFile(
          `${artifact}/${name}-${width}-axe.json`,
          JSON.stringify(audit.violations, null, 2),
        );
        expect(
          audit.violations.filter((v) =>
            ["serious", "critical"].includes(v.impact || ""),
          ),
        ).toEqual([]);
      }
    }
    await page.goto("/admin/distributors");
    const opener = page.getByRole("button", {
      name: "Добавить дистрибьютора",
      exact: true,
    });
    await opener.click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await fits(page);
    await page.screenshot({
      path: `${artifact}/distributor-form-${width}.png`,
      fullPage: true,
    });
    await page.keyboard.press("Escape");
    await expect(modal).not.toBeVisible();
    await expect(opener).toBeFocused();
    expect(errors).toEqual([]);
  });
