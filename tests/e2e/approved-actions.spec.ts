import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("landing serif, admin sans, stable busy actions and dashboard-only rows", async ({
  page,
}) => {
  await page.goto("/");
  const landing = page
    .locator(".editorial-home .bpm-primary-editorial")
    .first();
  await expect(landing).toBeVisible();
  await expect(landing).toHaveCSS("font-size", "19px");
  expect(
    await landing.evaluate((el) => getComputedStyle(el).fontFamily),
  ).toMatch(/playfair/i);
  await expect(landing).toHaveCSS("border-radius", "12px");
  await expect(landing).toHaveCSS("background-color", "rgb(58, 38, 64)");
  await expect(page.locator(".bpm-story-row")).toHaveCount(0);
  const inverse = page.getByRole("button", { name: "Open menu", exact: true });
  await expect(inverse).toHaveCSS("color", "rgb(251, 247, 244)");
  await expect(inverse).toHaveCSS("transition-duration", "0s");

  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  const submit = page.getByRole("button", { name: "Sign in", exact: true });
  expect(
    await submit.evaluate((el) => getComputedStyle(el).fontFamily),
  ).toMatch(/inter/i);
  await expect(submit).toHaveCSS("font-size", "13px");
  const before = await submit.boundingBox();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/admin/login", async (route) => {
    if (route.request().method() === "POST") await gate;
    await route.continue();
  });
  try {
    await submit.click();
    const pending = page.getByRole("button", {
      name: "Signing in…",
      exact: true,
    });
    await expect(pending).toBeDisabled();
    await expect(pending).toHaveAttribute("aria-busy", "true");
    const during = await pending.boundingBox();
    expect(during?.width).toBe(before?.width);
    expect(during?.height).toBe(before?.height);
  } finally {
    release();
  }
  await expect(page).toHaveURL(/\/admin$/);
  await page.unroute("**/admin/login");
  await expect(
    page.getByRole("button", { name: "Log out", exact: true }),
  ).toHaveCSS("display", "inline-flex");
  const primary = page.getByRole("link", {
    name: "Create article",
    exact: true,
  });
  expect(
    await primary.evaluate((el) => getComputedStyle(el).fontFamily),
  ).toMatch(/inter/i);
  await expect(primary).toHaveCSS("background-color", "rgb(58, 38, 64)");
  const row = page.locator(".admin-dashboard .bpm-story-row").first();
  await expect(row).toBeVisible();
  expect(await row.textContent()).not.toMatch(/[→↗]/);
  await row.hover();
  await expect(row).toHaveCSS("background-color", "rgb(58, 38, 64)");
  await expect(row).toHaveCSS("color", "rgb(251, 247, 244)");
  await row.focus();
  await expect(row).toHaveCSS("outline-width", "3px");
  await expect(row).toHaveCSS("transition-duration", "0s");
  await page.goto("/admin/articles");
  await expect(page.locator(".bpm-story-row")).toHaveCount(0);
  for (const button of await page.locator(".bpm-action").all()) {
    expect(
      await button.evaluate((el) => getComputedStyle(el).fontFamily),
    ).toMatch(/inter/i);
  }
});

test("capsule filters toggle accessibly and remain mobile-only", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/articles");
  const capsule = page.getByRole("button", {
    name: "Filter articles",
    exact: true,
  });
  await expect(capsule).toHaveCSS("border-radius", "999px");
  expect((await capsule.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(capsule).toHaveAttribute("aria-pressed", "false");
  await capsule.click();
  const open = page.getByRole("button", { name: "Close filters", exact: true });
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await expect(open).toHaveCSS("color", "rgb(251, 247, 244)");
  await page.getByRole("combobox", { name: "Category", exact: true }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("combobox", { name: "Category", exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(open).toBeHidden();
  await expect(page.locator(".bpm-story-row")).toHaveCount(0);
});
