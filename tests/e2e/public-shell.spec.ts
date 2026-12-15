import { expect, test } from "@playwright/test";

test("public pages share one working page scrollbar and a dark footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scrollbar = page.getByRole("slider", { name: "Page scroll position" });
  for (const path of ["/", "/lookbook", "/contacts", "/articles"]) {
    await page.goto(path);
    await expect(scrollbar).toHaveCount(1);
    await expect(scrollbar).toBeVisible();
    await expect(page.locator(".site-footer")).toHaveCSS(
      "background-color",
      "rgb(56, 13, 27)",
    );
    await scrollbar.press("PageDown");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await scrollbar.press("Home");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await scrollbar.press("End");
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollHeight - innerHeight - scrollY,
        ),
      )
      .toBeLessThanOrEqual(1);
  }
  await page.goto("/admin/login");
  await expect(page.locator(".landing-scrollbar")).toHaveCount(0);
});

test.describe("touchscreens", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 700 } });

  test("keep native page scrolling", async ({ page }) => {
    await page.goto("/contacts");
    const scrollbar = page.locator(".landing-scrollbar[data-ready]");
    await expect(scrollbar).toHaveCount(1);
    await expect(scrollbar).toBeHidden();
    await expect(page.locator("html")).not.toHaveCSS("scrollbar-width", "none");
  });
});
