import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
const artifacts = "test-results/advertising-workspace";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
for (const width of [320, 375, 768, 1024, 1440]) {
test(`Russian advertising views at ${width}px, real data and accessible controls`, async ({
  page,
}) => {
  test.setTimeout(180000);
  await mkdir(artifacts, { recursive: true });
  await login(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    for (const tab of [
      "campaigns",
      "assets",
      "placements",
      "calendar",
      "analytics",
      "editor",
    ]) {
      await page.goto(
        tab === "editor"
          ? "/admin/advertising/81000000-0000-4000-8000-000000000003"
          : `/admin/advertising?tab=${tab}`,
      );
      await expect(page.locator(".admin-page-heading h1")).toHaveText(
        tab === "editor" ? "Редактировать кампанию" : "Реклама",
      );
      await expect(page.locator(".admin-page-heading h1")).toBeVisible();
      await expect(page.locator(".admin-shell[aria-busy=true]")).toHaveCount(0);
      if (tab === "editor")
        await expect(
          page.getByLabel("Название кампании", { exact: true }),
        ).toHaveValue("Формула ухода");
      else
        await expect(
          page.locator(".ad-subnav [aria-current=page]"),
        ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // Full-page captures must include thumbnails below the viewport too.
      await page.locator(".ad-asset-preview img").evaluateAll(async (images) => {
        await Promise.all(images.map(async (element) => {
          const image = element as HTMLImageElement;
          image.loading = "eager";
          await image.decode();
        }));
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${tab} at ${width}`,
      ).toBe(true);
      await page.screenshot({
        path: `${artifacts}/${tab}-${width}.png`,
        caret: "initial",
        fullPage: true,
      });
      if (width === 375 || width === 1440) {
        const audit = await new AxeBuilder({ page }).analyze();
        await writeFile(
          `${artifacts}/${tab}-${width}-axe.json`,
          JSON.stringify(audit.violations, null, 2),
        );
        expect(
          audit.violations.filter((v) =>
            ["serious", "critical"].includes(v.impact || ""),
          ),
        ).toEqual([]);
      }
    }
  expect(errors).toEqual([]);
});
}
test("filters, keyboard status menu, inspector and empty recovery retain URL state", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/advertising?days=7");
  await page.getByLabel("Кампания или рекламодатель").fill("Ритуал");
  await page.getByRole("combobox", { name: "Сортировка", exact: true }).click();
  await page
    .getByRole("option", { name: "По приоритету", exact: true })
    .click();
  await page.getByRole("button", { name: "Применить", exact: true }).click();
  await expect(page).toHaveURL(/days=7/);
  await expect(page).toHaveURL(/sort=priority/);
  const row = page.locator("[data-campaign-row]");
  await expect(row).toHaveCount(1);
  await row
    .getByRole("button", { name: "Предпросмотр: Ритуал сияния" })
    .click();
  await expect(page.locator("#ad-inspector")).toBeFocused();
  const status = row.getByRole("combobox");
  await status.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(status).toBeFocused();
  await row.getByRole("link", { name: "Ритуал сияния", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "К списку кампаний" }),
  ).toHaveAttribute("href", /days=7/);
  await page.getByRole("link", { name: "К списку кампаний" }).click();
  await page
    .getByLabel("Кампания или рекламодатель")
    .fill("No result unique 8273");
  await page.getByRole("button", { name: "Применить", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Кампании не найдены" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Сбросить фильтры" }).click();
  await expect(page.locator("[data-campaign-row]").first()).toBeVisible();
  await page.goto("/admin/advertising?tab=assets");
  await page.getByLabel("Поиск по ID, типу или размеру").fill("Изображение");
  await page.getByRole("button", { name: "Найти материал" }).click();
  await expect(page.locator(".ad-library-item")).toHaveCount(14);
});
test("reference placement flow, asset presets, dirty navigation and save failure recovery", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/advertising?tab=placements&slot=article%3A1");
  await page.getByRole("link", { name: "Создать здесь", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Формат", exact: true }),
  ).toContainText("Внутри статьи");
  await expect(
    page.getByLabel("Статья · первая пауза", { exact: true }),
  ).toBeChecked();
  await page
    .getByLabel("Название кампании", { exact: true })
    .fill("Проверка локальных изменений");
  await page.getByRole("link", { name: "К списку кампаний" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByLabel("Название кампании", { exact: true }),
  ).toHaveValue("Проверка локальных изменений");
  await page.getByLabel("Автоматически", { exact: true }).check();
  await expect(
    page.getByLabel("Статья · первая пауза", { exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Вручную", { exact: true }).check();
  const preview = page.getByRole("region", {
    name: "Интерактивная схема размещения",
  });
  await preview
    .getByRole("button", {
      name: "Выбрать: Статья · вторая пауза",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Статья · вторая пауза", { exact: true }),
  ).toBeChecked();
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect(page.getByLabel("Рекламодатель / организатор")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByLabel("Рекламодатель / организатор").fill("Проверка");
  await page.route("**/admin/advertising/new?**", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Соединение прервано" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Название кампании", { exact: true }),
  ).toHaveValue("Проверка локальных изменений");
  page.on("dialog", (d) => d.accept());
  await page.goto(
    "/admin/advertising?tab=assets&assetq=81000000-0000-4000-8000-000000000100",
  );
  await expect(page.locator(".ad-library-item")).toHaveCount(1);
  await page
    .getByRole("link", { name: "Создать кампанию", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("combobox", { name: "Основной материал", exact: true }),
  ).not.toContainText("Нет материала");
});
