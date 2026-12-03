import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
const artifacts = "test-results/admin-collections-update";
test.afterAll(async () => {
  await sql.end();
});
test.beforeEach(async ({ page }) => {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("article filters, dates and dedicated statistics use real totals", async ({
  page,
}) => {
  await page.goto("/admin/articles");
  await expect
    .poll(() => page.locator(".admin-context-anchor").getAttribute("style"))
    .toContain("--subnav-offset");

  await expect(
    page.getByRole("link", { name: "Сбросить фильтры", exact: true }),
  ).toHaveCount(0);
  const help = page.getByRole("button", {name:"Как считаются просмотры", exact:true});
  await help.click();
  await expect(page.locator(".article-views-help-panel")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".article-views-help-panel")).not.toBeVisible();
  await page
    .getByRole("navigation", { name: "Дата статьи", exact: true })
    .getByRole("link", { name: "Создано", exact: true })
    .click();

  await expect(page).toHaveURL(/date=created/);
  await expect
    .poll(() => page.locator(".admin-context-anchor").getAttribute("style"))
    .toContain("--subnav-offset");
  await page.getByLabel("Заголовок, автор или тег").fill("review");
  await page.getByRole("button", { name: "Применить", exact: true }).click();
  await expect(page).toHaveURL(/q=review/);
  await expect(page).toHaveURL(/date=created/);
  const clear = page
    .locator(".article-library-filters")
    .getByRole("link", { name: "Сбросить фильтры", exact: true });
  await expect(clear).toBeVisible();
  await clear.click();
  await expect(page).not.toHaveURL(/q=review/);
  await expect(page).toHaveURL(/date=created/);
  await page
    .locator(".admin-context-strip")
    .getByRole("link", { name: "Статистика", exact: true })
    .click();
  await expect(
    page.locator(
      ".article-library-filters,.article-library-table,.article-library-pagination,.article-draft-tray",
    ),
  ).toHaveCount(0);
  const [count] =
    await sql`select count(*)::int as articles, coalesce(sum(views),0)::int as views from articles`;
  await expect(
    page
      .locator(".workspace-metrics > div")
      .filter({ hasText: "Измеренные просмотры" })
      .locator("dd"),
  ).toHaveText(count.views.toLocaleString("ru-RU"));
  await expect(
    page
      .locator(".workspace-metrics > div")
      .filter({ has: page.locator("dt", { hasText: /^Статьи$/ }) })
      .locator("dd"),
  ).toHaveText(count.articles.toLocaleString("ru-RU"));
  await page.locator(".article-subcategory-stats summary").first().click();
  await expect(
    page.locator(".article-subcategory-stats details[open] table"),
  ).toBeVisible();
});

test("category color inheritance saves without changing articles", async ({
  page,
}) => {
  const before =
    await sql`select * from journal_category_settings where name='Fashion'`;
  const [articleBefore] =
    await sql`select md5(string_agg(row_to_json(a)::text,'' order by id)) as digest from articles a`;
  try {
    await page.goto("/admin/articles/categories");
    await expect
      .poll(() => page.locator(".admin-context-anchor").getAttribute("style"))
      .toContain("--subnav-offset");

    await page
      .getByRole("navigation", { name: "Категории", exact: true })
      .getByRole("button", { name: /^Fashion/ })
      .click();
    const first = page.locator(".category-children li").first();
    const tag = await first.locator("button").first().innerText();
    await first.locator("button").first().click();
    await page
      .getByRole("button", { name: "Цвет #395d85", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Как у категории", exact: true })
      .click();
    await page
      .locator(".category-color-studio")
      .getByRole("button", { name: "Fashion", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Цвет #85452f", exact: true })
      .click();
    await expect(first.locator(".category-color-chip")).toHaveCSS(
      "background-color",
      "rgb(133, 69, 47)",
    );
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(page.locator(".category-save [role=status]")).toHaveText(
      "Сохранено",
    );
    const [saved] =
      await sql`select color,subcategory_colors from journal_category_settings where name='Fashion'`;
    expect(saved.color).toBe("#85452f");
    expect(saved.subcategory_colors[tag.trim()]).toBeUndefined();
    const [articleAfter] =
      await sql`select md5(string_agg(row_to_json(a)::text,'' order by id)) as digest from articles a`;
    expect(articleAfter.digest).toBe(articleBefore.digest);
    await first.getByRole("button", { name: /Убрать/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  } finally {
    if (before.length)
      await sql`update journal_category_settings set color=${before[0].color},subcategories=${sql.json(before[0].subcategories)},subcategory_colors=${sql.json(before[0].subcategory_colors)},updated_at=${before[0].updated_at} where name='Fashion'`;
    else await sql`delete from journal_category_settings where name='Fashion'`;
  }
});

test("campaign preview selection and versions preserve the campaigns", async ({
  page,
}) => {
  await page.goto("/admin/advertising");
  await expect
    .poll(() => page.locator(".admin-context-anchor").getAttribute("style"))
    .toContain("--subnav-offset");

  const rows = page.locator("[data-campaign-row]");
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  const target = rows.nth(Math.min(1, count - 1));
  const id = await target.getAttribute("data-campaign-row");
  await target.getByRole("button", { name: /Предпросмотр:/ }).click();
  await expect(page.locator("#ad-inspector")).toBeFocused();
  await expect(target).toHaveAttribute("data-selected", "true");
  await rows.first().hover();
  await expect(target).toHaveAttribute("data-selected", "true");
  const [record] = await sql`select * from ad_campaigns where id=${id!}`;
  const inspector = page.locator("#ad-inspector");
  await expect(inspector.locator("h2")).toHaveText(
    (record.draft || record.data).name,
  );
  const published = inspector.getByRole("button", {
    name: "Опубликованный",
    exact: true,
  });
  if (record.state !== "draft") {
    await published.click();
    await expect(inspector.locator("h2")).toHaveText(record.data.name);
  } else await expect(published).toBeDisabled();
  const [after] = await sql`select * from ad_campaigns where id=${id!}`;
  expect(after).toEqual(record);
});

test("collections reflow and section navigation align at five widths", async ({
  page,
}) => {
  test.setTimeout(180000);
  await mkdir(artifacts, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, path] of [
      ["articles", "/admin/articles"],
      ["statistics", "/admin/articles?tab=statistics"],
      ["categories", "/admin/articles/categories"],
      ["ads", "/admin/advertising"],
      ["subscriptions", "/admin/subscriptions"],
      ["distributors", "/admin/distributors"],
    ]) {
      await page.goto(path);

      await expect(page.locator("h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (name !== "distributors")
        await expect
          .poll(() =>
            page
              .locator(".admin-context-anchor")
              .evaluate((e) => e.style.getPropertyValue("--subnav-offset")),
          )
          .not.toBe("");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${name} overflows at ${width}`,
      ).toBe(true);
      if (
        width === 1440 &&
        ["articles", "ads", "subscriptions"].includes(name)
      ) {
        const active = await page
          .locator(".admin-ribbon-item.is-active")
          .boundingBox();
        const nav = await page
          .locator(".admin-context-anchor > nav")
          .boundingBox();
        expect(Math.abs(active!.x - nav!.x)).toBeLessThan(3);
      }
      if (width === 375) {
        const audit = await new AxeBuilder({ page })
          .exclude("nextjs-portal")
          .analyze();
        const violations = audit.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        );
        await writeFile(
          `${artifacts}/${name}-axe.json`,
          JSON.stringify(violations, null, 2),
        );
        expect(violations, `${name} accessibility`).toEqual([]);
      }
      await page.screenshot({
        path: `${artifacts}/${name}-${width}.png`,
        fullPage: true,
        caret: "initial",
      });
    }
  }
  await page.getByRole("button", { name: "Карта: предпросмотр", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  const add = page.getByRole("button", {
    name: "Добавить дистрибьютора",
    exact: true,
  });
  await add.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
  expect(errors).toEqual([]);
});
