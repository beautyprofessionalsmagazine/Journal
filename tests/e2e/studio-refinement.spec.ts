import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
test.use({ reducedMotion: "reduce" });
const artifacts = "test-results/studio-refinement";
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
  await mkdir(artifacts, { recursive: true });
});

test("studio edits, undo, tabs, live hover and modal preview retain focus", async ({
  page,
  request,
}) => {
  const unauthenticated = await request.get("/admin/site-layout/preview", {
    maxRedirects: 0,
  });
  expect(unauthenticated.status()).toBe(307);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin/site-layout");
  const inspector = page.locator("#composer-inspector");
  const name = inspector.getByLabel("Название раздела", { exact: true });
  const original = await name.inputValue();
  await name.fill(`${original} review`);
  await expect(
    page.getByRole("button", { name: "Сохранить черновик", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Отменить изменение макета", exact: true })
    .click();
  await expect(name).toHaveValue(original);
  await inspector.getByRole("button", { name: "Макет", exact: true }).click();
  await expect(
    inspector.getByRole("button", { name: "Выбрать макет раздела", exact: true }),
  ).toBeVisible();
  await inspector
    .getByRole("button", { name: "Выбрать макет раздела", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Изменить макет", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const hint = page.getByRole("button", {
    name: `Предпросмотр раздела: ${original}`,
    exact: true,
  });
  await hint.hover();
  await expect(page.locator(".hover-preview-panel:popover-open")).toBeVisible();
  await expect(
    page.locator(".hover-preview-panel:popover-open iframe"),
  ).toHaveAttribute("src", /\/admin\/site-layout\/preview/);
  await expect(
    page
      .frameLocator(".hover-preview-panel:popover-open iframe")
      .locator(".composer-live-preview"),
  ).toBeVisible();
  await expect(page.locator(".hover-preview-panel:popover-open iframe")).toHaveCSS("width", "1200px");
  await page.screenshot({ path: `${artifacts}/layout-hover.png` });
  await hint.click();
  const dialog = page.getByRole("dialog", { name: original, exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("iframe")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(hint).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
  await page.getByRole("button", { name: "Типографика", exact: true }).click();
  await expect(page.locator(".typography-sample h3")).toBeVisible();
  await expect(page.locator(".composer-grid")).not.toBeVisible();
  await page.screenshot({ path: `${artifacts}/typography-verified.png` });
  await page.getByRole("button", { name: "Навигация", exact: true }).click();
  await expect(page.locator(".studio-navigation-preview")).toBeVisible();
  await page.screenshot({ path: `${artifacts}/navigation.png` });
});

test("category colors and nested filters, dashboard hover, ad modal and asset rename", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const row = page.locator(".overview-article-hover").first();
  await row.hover();
  await expect(page.locator(".hover-preview-panel:popover-open")).toBeVisible();
  await expect(row.locator(".category-pill").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".hover-preview-panel:popover-open")).toHaveCount(
    0,
  );
  await page.goto("/admin/articles");
  await page.getByRole("combobox", { name: "Категория", exact: true }).click();
  const parent = page.getByRole("option", { name: "Fashion", exact: true });
  await parent.hover();
  const sub = page.locator('[role="option"] .category-suboption').first();
  await expect(sub).toBeVisible();
  const subName = await sub.innerText();
  await sub.click();
  await page.getByRole("button", { name: "Применить", exact: true }).click();
  await expect(page).toHaveURL(/category=Fashion/);
  expect(new URL(page.url()).searchParams.get("subcategory")).toBe(subName);
  const scoped =
    await sql`select count(*)::int as count from articles where category='Fashion' and ${subName}=any(tags)`;
  if (scoped[0].count === 0)
    await expect(page.locator(".article-clickable-row")).toHaveCount(0);
  await page.goto("/admin/advertising");
  await page.locator(".ad-saved-page-links summary").click();
  const preview = page.locator(".ad-saved-page-links button").first();
  const tabsBefore = page.context().pages().length;
  await preview.click();
  await expect(page.locator("dialog[open] iframe")).toBeVisible();
  expect(page.context().pages().length).toBe(tabsBefore);
  await page.keyboard.press("Escape");
  await expect(preview).toBeFocused();
  await page.goto("/admin/advertising?tab=assets");
  const first = page.locator(".ad-library-item").first();
  const oldName = await first.locator("h3").innerText();
  await first.getByRole("button", { name: /^Переименовать/ }).click();
  await first.getByLabel("Название материала").fill("Review named material");
  await first
    .getByRole("button", { name: "Сохранить название", exact: true })
    .click();
  await expect(first.locator("h3")).toHaveText("Review named material");
  await page.reload();
  await expect(first.locator("h3")).toHaveText("Review named material");
  await first.getByRole("button", { name: /^Переименовать/ }).click();
  await first.getByLabel("Название материала").fill(oldName);
  await first
    .getByRole("button", { name: "Сохранить название", exact: true })
    .click();
  await expect(first.locator("h3")).toHaveText(oldName);
});

test("all changed workspaces reflow at required widths and pass accessibility checks", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const route of [
    "/admin",
    "/admin/articles",
    "/admin/advertising",
    "/admin/advertising?tab=assets",
    "/admin/site-layout",
    "/admin/site-layout?view=typography",
    "/admin/site-layout?view=navigation",
    "/admin/advertising?tab=calendar",
    "/admin/distributors",
    "/admin/subscriptions",
  ]) {
    await page.goto(route);
    if (route === "/admin/site-layout")
      await expect(
        page
          .frameLocator(".composer-preview iframe")
          .locator(".composer-live-preview"),
      ).toBeVisible();
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => document.fonts.ready);
      if (route === "/admin/site-layout" && width >= 768) {
        const canvas = await page.locator(".composer-preview").boundingBox();
        const inspector = await page
          .locator(".composer-inspector")
          .boundingBox();
        expect(Math.abs(canvas!.y - inspector!.y)).toBeLessThan(2);
        expect(inspector!.x).toBeGreaterThan(canvas!.x);
      }

      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        `${route} at ${width}`,
      ).toBeLessThanOrEqual(1);
      await page.screenshot({
        path: `${artifacts}/${route.replace(/[^a-z]+/g, "-")}-${width}.png`,
        fullPage: true,
      });
    }
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.filter((v) =>
        ["critical", "serious"].includes(v.impact || ""),
      ),
      route,
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});
