import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function reflow(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
}

for (const width of [320, 375, 768, 1024, 1280, 1440]) {
  test(`advertising views and wizard reflow at ${width}px`, async ({
    page,
  }) => {
    await login(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 950 });
    for (const tab of [
      "campaigns",
      "assets",
      "placements",
      "calendar",
      "analytics",
    ]) {
      await page.goto("/admin/advertising?tab=" + tab);
      await expect(
        page.locator(".ad-subnav [aria-current=page]"),
      ).toBeVisible();
      await expect(page.locator(".rotation-ui")).toBeVisible();
      await reflow(page);
      if (tab === "campaigns") {
        const columns = await page
          .locator(".ov")
          .evaluate(
            (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
          );
        expect(columns).toBe(width >= 1280 ? 3 : width > 860 ? 2 : 1);
        if (await page.locator(".mcard").count()) {
          await page
            .getByRole("button", { name: "Ротация на сайте", exact: true })
            .click();
          await page
            .getByRole("button", { name: "Телефон", exact: true })
            .click();
          await reflow(page);
        }
        if (width === 375 || width === 1440) {
          const audit = await new AxeBuilder({ page })
            .include(".rotation-ui")
            .analyze();
          expect(
            audit.violations.filter((v) =>
              ["serious", "critical"].includes(v.impact || ""),
            ),
          ).toEqual([]);
        }
      }
    }
    await page.goto("/admin/advertising/new");
    for (const name of [
      "Основное",
      "Баннеры",
      "Ссылка",
      "Ротация",
      "Проверка",
    ]) {
      await page.locator(".stepper").getByRole("button", { name }).click();
      await expect(page.locator("#stage-title")).toHaveText(name);
      await reflow(page);
    }
    if (width === 1440) {
      const audit = await new AxeBuilder({ page }).include(".stepper").analyze();
      expect(audit.violations).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}
test("search, filters, validation and dirty navigation preserve working input", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/advertising?days=7");
  await page.getByLabel("Кампания или рекламодатель").fill("no-such-campaign");
  await expect(page.locator(".mlist")).toContainText("Ничего не найдено");
  await page
    .locator(".filters")
    .getByRole("button", { name: /Черновик/ })
    .click();
  await expect(page).toHaveURL(/status=draft/);
  await expect(page).toHaveURL(/days=7/);
  await page.goto("/admin/advertising/new");
  await page
    .locator(".page-head")
    .getByRole("button", { name: "Добавить в ротацию" })
    .press("Enter");
  await expect(page.locator("#name")).toBeFocused();
  await page.locator("#name").fill("Проверка изменений");
  await page.getByRole("link", { name: "К кампаниям" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#name")).toHaveValue("Проверка изменений");
  await page.getByRole("button", { name: "Сохранить черновик" }).click();
  await expect(page.locator("#advertiser")).toBeFocused();
});
