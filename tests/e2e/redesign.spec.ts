import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const artifactRoot = "test-results/chrome-nude";
mkdirSync(artifactRoot, { recursive: true });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "local-redesign-test");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function settleImages(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 650) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 150));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
  });
  await page.waitForFunction(
    () =>
      [...document.images]
        .filter((img) => img.getBoundingClientRect().width > 0)
        .every((img) => img.complete),
    { timeout: 20000 },
  );
  await expect(page.locator('canvas[data-rendered="false"]')).toHaveCount(0, {
    timeout: 30000,
  });
}
async function assertNoOverflow(page: Page) {
  const result = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    offenders: [...document.querySelectorAll("body *")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.right > innerWidth + 1 &&
          getComputedStyle(el).position !== "fixed"
        );
      })
      .slice(0, 8)
      .map((el) => el.tagName + "." + el.className),
  }));
  expect(result.scroll, JSON.stringify(result)).toBeLessThanOrEqual(
    result.width + 1,
  );
}

test("public navigation, keyboard, search, collapse and private preview protection", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".adaptive-header")).toHaveAttribute(
    "data-collapsed",
    "false",
  );
  await page.evaluate(() => scrollTo(0, 500));
  await expect(page.locator(".adaptive-header")).toHaveAttribute(
    "data-collapsed",
    "true",
  );
  expect(
    await page
      .locator(".adaptive-header")
      .evaluate((el) => el.getBoundingClientRect().height),
  ).toBe(64);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator(".adaptive-header")).toHaveAttribute(
    "data-collapsed",
    "false",
  );
  await page
    .getByRole("button", { name: "Search articles", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("searchbox").fill("beauty");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/articles\?q=beauty/);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open menu", exact: true }),
  ).toBeFocused();
  await assertNoOverflow(page);
  await page.goto("/category/beauty");
  await expect(
    page.locator('.desktop-navigation a[href="/articles"]'),
  ).toHaveAttribute("aria-current", "true");
  await expect(
    page.locator('.desktop-navigation a[href="/category/beauty"]').last(),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/admin/site-layout/preview");
  await expect(page).toHaveURL(/admin\/login/);
  expect(errors).toEqual([]);
});

test("saved draft isolation, publish, rollback and unsaved-navigation protection", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto("/admin/site-layout");
  const initialTitle = await page
    .getByLabel("Section heading", { exact: true })
    .inputValue();
  await page
    .getByLabel("Section heading", { exact: true })
    .fill("Browser verified draft");
  await expect(
    page.getByText("Working draft · Unsaved", { exact: false }).first(),
  ).toBeVisible();
  await page
    .locator(".admin-ribbon")
    .getByRole("link", { name: "Articles", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep editing", exact: true }).click();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved" }),
  ).toBeVisible();
  const publicPage = await context.newPage();
  await publicPage.goto("/");
  await expect(publicPage.locator("main h1")).not.toHaveText(
    "Browser verified draft",
  );
  await expect(
    page
      .frameLocator('iframe[title="Homepage live preview"]')
      .locator(".editorial-home h1"),
  ).toHaveText("Browser verified draft");
  await page
    .getByRole("button", { name: "Publish saved draft", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Change summary")
    .fill("Verify homepage publication in browser");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Publish", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Layout published" }),
  ).toBeVisible();
  await publicPage.reload();
  await expect(publicPage.locator("main h1")).toHaveText(
    "Browser verified draft",
  );
  await page.reload();
  await page.locator(".composer-history summary").click();
  await page
    .locator(".composer-history li")
    .nth(1)
    .getByRole("button", { name: "Restore", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Change summary")
    .fill("Restore initial composition after browser test");
  await page
    .getByRole("button", { name: "Restore and publish", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Revision restored" }),
  ).toBeVisible();
  await publicPage.reload();
  await expect(publicPage.locator("main h1")).not.toHaveText(
    "Browser verified draft",
  );
  await expect(page.getByLabel("Section heading", { exact: true })).toHaveValue(
    initialTitle,
  );
  await publicPage.close();
});

test("responsive screenshots, real pages and accessibility", async ({
  page,
}) => {
  test.setTimeout(600000);
  await login(page);
  await page.goto("/");
  const article = await page
    .locator('main a[href^="/articles/"]')
    .first()
    .getAttribute("href");
  const routes: Record<string, string> = {
    home: "/",
    article: article!,
    category: "/category/beauty",
    issue: "/current-issue",
    admin: "/admin",
    editor: "/admin/site-layout",
    preview: "/admin/site-layout/preview",
  };
  const evidence: {
    page: string;
    violations: { id: string; impact?: string | null; nodes: unknown[] }[];
  }[] = [];
  for (const width of [320, 375, 768, 1024, 1440]) {
    mkdirSync(`${artifactRoot}/${width}`, { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of Object.entries(routes)) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await settleImages(page);
      await assertNoOverflow(page);
      if (name === "editor") {
        await expect(
          page
            .frameLocator('iframe[title="Homepage live preview"]')
            .locator('canvas[data-rendered="false"]'),
        ).toHaveCount(0, { timeout: 30000 });
      }
      await page.screenshot({
        caret: "initial",
        path: `${artifactRoot}/${width}/${name}.png`,
        fullPage: true,
      });
      if (name === "home") {
        await page
          .getByRole("button", { name: "Open menu", exact: true })
          .click();
        await page.screenshot({ path: `${artifactRoot}/${width}/drawer.png` });
        await page.keyboard.press("Escape");
        await page.evaluate(() => scrollTo(0, 450));
        await page.waitForTimeout(250);
        await page.screenshot({
          caret: "initial",
          path: `${artifactRoot}/${width}/collapsed.png`,
        });
      }
      if (width === 1440 && ["home", "editor", "article"].includes(name)) {
        const accessibility = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        evidence.push({ page: name, violations: accessibility.violations });
      }
      if (name === "preview") {
        expect(response?.headers()["x-robots-tag"]).toContain("noindex");
        expect(response?.headers()["cache-control"]).toContain("no-store");
      }
    }
  }
  writeFileSync(
    `${artifactRoot}/accessibility.json`,
    JSON.stringify(evidence, null, 2),
  );
  expect(
    evidence.flatMap((entry) =>
      entry.violations.map((v) => ({
        page: entry.page,
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
      })),
    ),
  ).toEqual([]);
});

test("layout recovery, keyboard ordering, visibility and authored select", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto("/admin/site-layout");
  const original = await page
    .getByLabel("Section heading", { exact: true })
    .inputValue();
  const stale = await context.newPage();
  await stale.goto("/admin/site-layout");
  await page
    .getByLabel("Section heading", { exact: true })
    .fill(`Saved recovery test ${Date.now()}`);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved" }),
  ).toBeVisible();
  await stale
    .getByLabel("Section heading", { exact: true })
    .fill("Stale input preserved");
  await stale.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(stale.locator("p[role=alert]:visible")).toContainText(
    "another session",
  );
  await expect(
    stale.getByLabel("Section heading", { exact: true }),
  ).toHaveValue("Stale input preserved");
  await stale.close();
  await page
    .getByLabel("Section heading", { exact: true })
    .fill("Offline input preserved");
  await page.route("**/admin/site-layout", async (route) => {
    if (route.request().method() === "POST")
      await route.abort("internetdisconnected");
    else await route.continue();
  });
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.locator("p[role=alert]:visible")).toContainText(
    "changes are preserved",
  );
  await expect(page.getByLabel("Section heading", { exact: true })).toHaveValue(
    "Offline input preserved",
  );
  await page.unroute("**/admin/site-layout");
  await page.getByLabel("Section heading", { exact: true }).fill(original);
  const variant = page.getByRole("button", {
    name: "Signature introduction",
    exact: true,
  });
  await variant.focus();
  await page.keyboard.press("Enter");
  await expect(variant).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Compact introduction", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Move Magazine introduction down",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Hide About the magazine", exact: true })
    .click();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Publish saved draft", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Change summary")
    .fill("Verify section ordering and visibility");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Publish", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Layout published" }),
  ).toBeVisible();
  const live = await context.newPage();
  await live.goto("/");
  await expect(live.locator("[data-section-type]").first()).toHaveAttribute(
    "data-section-type",
    "coverInterview",
  );
  await expect(live.locator('[data-section-type="aboutMagazine"]')).toHaveCount(
    0,
  );
  await live.close();
  await page.locator(".composer-history summary").click();
  await page
    .locator(".composer-history li")
    .nth(1)
    .getByRole("button", { name: "Restore", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Change summary")
    .fill("Restore baseline after ordering test");
  await page
    .getByRole("button", { name: "Restore and publish", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Revision restored" }),
  ).toBeVisible();
  await context.clearCookies();
  await page
    .getByLabel("Section heading", { exact: true })
    .fill("Expired session input");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.locator("p[role=alert]:visible")).toContainText(
    "session has expired",
  );
  await expect(page.getByLabel("Section heading", { exact: true })).toHaveValue(
    "Expired session input",
  );
});

test("secondary pages, admin workflows, crop dialog and reduced motion", async ({
  page,
}) => {
  test.setTimeout(180000);
  await login(page);
  await page.goto("/admin/articles");
  const edit = await page
    .locator('a[href*="/edit?"]')
    .first()
    .getAttribute("href");
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/about",
      "/contacts",
      "/privacy-policy",
      "/user-agreement",
      "/subscribe",
      "/where-to-find",
      "/admin/articles",
      "/admin/articles/create",
      edit!,
      "/admin/lookbook",
      "/admin/subscriptions",
      "/admin/distributors",
      "/admin/analytics",
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await assertNoOverflow(page);
      await page.screenshot({
        caret: "initial",
        path: `${artifactRoot}/${width}/${path.replaceAll("/", "-")}.png`,
        fullPage: true,
      });
      if (["/privacy-policy", "/user-agreement"].includes(path)) {
        await expect(
          page
            .getByRole("link", {
              name: "beautyprofessionalsmagazine@gmail.com",
              exact: true,
            })
            .first(),
        ).toHaveAttribute(
          "href",
          "mailto:beautyprofessionalsmagazine@gmail.com",
        );
        await expect(
          page.getByText("These documents aren’t available yet.", {
            exact: false,
          }),
        ).toBeVisible();
      }
    }
  }
  await page.goto(edit!);
  await page
    .getByRole("button", { name: "Adjust cover framing", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByLabel("Preserve complete artwork / embedded lettering (contain)")
    .check();
  await page.screenshot({ path: `${artifactRoot}/crop-artwork.png` });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open menu", exact: true }),
  ).toBeFocused();
});

test("PDF reader renders pages, navigates by keyboard and restores focus", async ({
  page,
}) => {
  await page.goto("/current-issue");
  const launch = page.getByRole("button", {
    name: "Read the issue",
    exact: true,
  });
  await launch.click();
  const reader = page.getByRole("dialog");
  await expect(reader).toBeVisible();
  await expect(
    reader.locator('canvas[data-rendered="true"]').first(),
  ).toBeVisible({ timeout: 45000 });
  await page.keyboard.press("ArrowRight");
  await expect(
    reader.locator('canvas[aria-label$="page 3"][data-rendered="true"]'),
  ).toBeVisible({ timeout: 45000 });
  await page.screenshot({ path: `${artifactRoot}/pdf-reader.png` });
  await page.keyboard.press("Escape");
  await expect(reader).not.toBeVisible();
  await expect(launch).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});

test("secondary page and admin form accessibility", async ({ page }) => {
  test.setTimeout(180000);
  await login(page);
  const evidence: { path: string; violations: unknown[] }[] = [];
  for (const path of [
    "/category/beauty",
    "/subscribe",
    "/admin",
    "/admin/articles/create",
    "/admin/lookbook",
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    evidence.push({ path, violations: result.violations });
  }
  writeFileSync(
    `${artifactRoot}/secondary-accessibility.json`,
    JSON.stringify(evidence, null, 2),
  );
  expect(
    evidence.flatMap((e) =>
      e.violations.map((v) => ({ path: e.path, violation: v })),
    ),
  ).toEqual([]);
});
