import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";

import postgres from "postgres";
import { randomUUID } from "node:crypto";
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
const artifacts =
  process.env.JOURNAL_TEST_ARTIFACTS || "test-results/advertising-release";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /Войти/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Обзор", exact: true }),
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
      await expect(page.locator("#admin-content h1").first()).toBeVisible();
      if (route.endsWith("/new"))
        await expect(page.locator("#name")).toBeVisible();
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
  await page.locator("#name").fill("Local verification campaign");
  await page.locator("#advertiser").fill("Local fixture");
  await page
    .locator(".stepper")
    .getByRole("button", { name: "Баннеры" })
    .click();
  for (const [key, file] of [
    ["desktopAssetId", "top"],
    ["wideAssetId", "section"],
    ["mobileAssetId", "top-mobile"],
  ]) {
    await page.locator("#" + key).click();
    await page
      .getByRole("dialog")
      .locator("input[type=file]")
      .setInputFiles("tests/fixtures/advertising/velvet-" + file + ".png");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  await page
    .locator(".stepper")
    .getByRole("button", { name: "Ссылка" })
    .click();
  await page.locator("#alt").fill("Local campaign test artwork");
  await page.locator("#destination").fill("https://example.test/campaign");
  await page
    .locator(".stepper")
    .getByRole("button", { name: "Проверка" })
    .click();
  for (const check of await page.locator(".ccard").all()) await check.click();
  await page
    .locator(".page-head")
    .getByRole("button", { name: "Сохранить черновик" })
    .click();
  await expect(page.locator(".toast")).toContainText("Черновик сохранён");
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  const publicPage = await context.newPage();
  await publicPage.goto("/");
  await expect(publicPage.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
  const preview = await context.newPage();
  await preview.goto(`/admin/advertising/preview?id=${id}`);
  await expect(
    preview.locator(`[data-campaign="${id}"]`).first(),
  ).toBeVisible();
  await preview
    .locator(`[data-campaign="${id}"]`)
    .first()
    .scrollIntoViewIfNeeded();
  await preview.waitForTimeout(1500);
  expect(
    (
      await sql`select count(*)::int as count from ad_events where campaign_id=${id}`
    )[0].count,
  ).toBe(0);
  await preview.close();
  await page
    .locator(".page-head")
    .getByRole("button", { name: "Добавить в ротацию" })
    .click();
  await expect(page.locator(".ov-info")).toContainText(
    "Local verification campaign",
  );
  const others =
    await sql`update ad_campaigns set state='paused' where id<>${id} and state='active' returning id`;
  try {
    await publicPage.bringToFront();
    await publicPage.goto("/");
    const ad = publicPage.locator(`[data-campaign="${id}"]`).first();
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
    await page.goto("/admin/advertising/" + id);
    // Draft edit is separate from live data, and version mismatch must preserve user input.
    await page.locator("#name").fill("Unpublished changed name");
    await page
      .getByRole("button", { name: "Сохранить черновик", exact: true })
      .click();
    await expect(page.locator(".toast")).toContainText("Черновик сохранён");
    const [row] = await sql`select data,draft from ad_campaigns where id=${id}`;
    expect(row.data.name).toBe("Local verification campaign");
    expect(row.draft.name).toBe("Unpublished changed name");
    await sql`update ad_campaigns set version=version+1 where id=${id}`;
    await page.locator("#name").fill("Conflict keeps this input");
    await page
      .getByRole("button", { name: "Сохранить черновик", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Другой редактор" }),
    ).toBeVisible();
    await expect(page.locator("#name")).toHaveValue(
      "Conflict keeps this input",
    );
    page.on("dialog", (d) => d.accept());
    await page.goto("/admin/advertising?selected=" + id);
    await page.getByRole("button", { name: "Убрать из ротации" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Убрать", exact: true })
      .click();
    await expect(page.locator(".ov-info")).toContainText("Не в ротации");
    await publicPage.reload();
    await expect(publicPage.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
  } finally {
    await publicPage.close();
    if (others.length)
      await sql`update ad_campaigns set state='active' where id in ${sql(others.map((row) => row.id))}`;
  }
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

test("duplicate and archive preserve the original and record history", async ({
  page,
}) => {
  await login(page);
  const [original] =
    await sql`select id, data, state, version from ad_campaigns order by updated_at desc limit 1`;
  expect(original).toBeTruthy();
  let duplicateId: string | undefined;
  try {
    await page.goto("/admin/advertising?selected=" + original.id);
    await page.getByRole("button", { name: "Копия", exact: true }).click();
    await expect(page.locator(".ov-info")).toContainText("(копия)");
    duplicateId = new URL(page.url()).searchParams.get("selected")!;
    const archive = page
      .locator(".ov-info")
      .getByRole("button", { name: "В архив", exact: true });
    await archive.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(archive).toBeFocused();
    await archive.click();
    await dialog.getByRole("button", { name: "В архив", exact: true }).click();
    await expect(page.locator(".ov-info")).toContainText("В архиве");
    await page.goto("/admin/advertising/" + duplicateId);
    await page.getByText("История кампании", { exact: true }).click();
    await expect(page.getByText(/Архивация/)).toBeVisible();
    const [copy] =
      await sql`select state from ad_campaigns where id=${duplicateId!}`;
    expect(copy.state).toBe("archived");
    const [unchanged] =
      await sql`select id, data, state, version from ad_campaigns where id=${original.id}`;
    expect(unchanged).toEqual(original);
  } finally {
    if (duplicateId && duplicateId !== original.id) {
      await sql`delete from ad_audit where campaign_id=${duplicateId}`;
      await sql`delete from ad_campaigns where id=${duplicateId}`;
    }
  }
});

test("an optional article ad break survives draft edits and can be removed", async ({
  page,
}) => {
  const id = randomUUID();
  const content = ["First", "Second", "Third", "Fourth"].map((text) => ({
    type: "paragraph",
    content: [{ type: "text", text }],
  }));
  await sql`insert into articles(id,title,slug,category,author,description,status,content_json) values(${id},'Ad break verification',${"ad-break-" + id},'Beauty','Local Reviewer','Local verification only','draft',${sql.json({ type: "doc", content })})`;
  try {
    await login(page);
    const edit = "/admin/articles/" + id + "/edit";
    const marker = page.locator(".ProseMirror [data-article-ad]");
    const read = async () =>
      (await sql`select content_json from articles where id=${id}`)[0]
        .content_json.content;
    const save = () =>
      page
        .getByRole("button", { name: "Сохранить черновик", exact: true })
        .first()
        .click();
    await page.goto(edit);
    await page.locator(".ProseMirror p").first().click();
    await page
      .getByRole("button", { name: "Вставить рекламное место после блока" })
      .click();
    await expect(marker).toHaveCount(1);
    await save();
    await expect.poll(async () => (await read())[1].type).toBe("adBreak");
    await page.reload();
    await expect(marker).toHaveCount(1);
    await page
      .getByRole("button", {
        name: "Убрать рекламное место и показывать рекламу в середине",
      })
      .click();
    await expect(marker).toHaveCount(0);
    await save();
    await expect.poll(async () => (await read()).length).toBe(4);
    expect(
      (await read()).map((n: (typeof content)[number]) => n.content[0].text),
    ).toEqual(["First", "Second", "Third", "Fourth"]);
  } finally {
    await sql`delete from articles where id=${id}`;
  }
});
