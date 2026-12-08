import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

test("Overview editorial desk reflows and opens its real workflows", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const desk = page.locator(".overview-desk");
  await expect(desk).toBeVisible();
  await expect(desk.locator(".overview-module")).toHaveCount(4);
  await expect(
    desk.getByText("Измеренные просмотры", { exact: true }),
  ).toBeVisible();
  await expect(desk.getByText("За всё время", { exact: true })).toBeVisible();
  await mkdir("test-results/overview-editorial-desk", { recursive: true });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
      `Reflow at ${width}px`,
    ).toBeLessThanOrEqual(1);
    const outsidePanel = await desk
      .locator(".overview-draft-action")
      .evaluate((el) => {
        const row = el.getBoundingClientRect();
        const panel = el.closest("section")!.getBoundingClientRect();
        return row.right > panel.right || row.left < panel.left;
      });
    expect(outsidePanel, `Attention action at ${width}px`).toBe(false);
    await page.screenshot({
      path: `test-results/overview-editorial-desk/overview-${width}.png`,
      fullPage: true,
      caret: "initial",
    });
    if (width === 375 || width === 1440) {
      const audit = await new AxeBuilder({ page }).analyze();
      expect(
        audit.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        ),
      ).toEqual([]);
    }
  }
  const edit = desk.getByRole("link", {
    name: "Продолжить редактирование",
    exact: true,
  });
  if (await edit.count())
    await expect(edit).toHaveAttribute(
      "href",
      /^\/admin\/articles\/[^/]+\/edit$/,
    );
  await desk.getByRole("link", { name: /^Подготовить статьи/ }).click();
  await expect(page).toHaveURL(/\/admin\/articles\?status=draft$/);
  await expect(page.locator(".admin-page-heading h1")).toBeVisible();
  await page.goto("/admin");
  await desk.locator(".overview-request-heading").getByRole("link").click();
  await expect(page).toHaveURL(/channel=physical&status=pending/);
  await expect(page.locator(".admin-page-heading h1")).toBeVisible();
  await page.goto("/admin");
  await desk.getByRole("link", { name: "Подробнее", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/analytics$/);
  await expect(page.locator(".admin-page-heading h1")).toBeVisible();
  expect(errors).toEqual([]);
});
