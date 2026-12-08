import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

const artifacts = "test-results/admin-ux-refinement";
test.use({ reducedMotion: "reduce" });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator("h1")).toHaveText("Обзор");
}
async function editorPath(page: Page) {
  await page.goto("/admin/articles");
  return (await page
    .locator(".article-library-story a")
    .first()
    .getAttribute("href")) as string;
}
test.beforeEach(async ({ page }) => {
  await mkdir(artifacts, { recursive: true });
  await login(page);
});

test("attached categories support hover, keyboard, URL filters and action help", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin/articles");
  const trigger = page.getByRole("combobox", {
    name: "Категория",
    exact: true,
  });
  await trigger.click();
  await expect
    .poll(async () => {
      const triggerBox = await trigger.boundingBox();
      const popupBox = await page.getByRole("listbox").boundingBox();
      return Math.abs(triggerBox!.width - popupBox!.width);
    })
    .toBeLessThan(2);
  const parent = page.getByRole("option", { name: "Fashion", exact: true });
  await parent.hover();
  const popup = page.getByRole("listbox");
  const groups = popup.getByRole("group");
  await expect(groups).toHaveCount(2);
  await expect
    .poll(async () =>
      groups.evaluateAll((nodes) => {
        const [first, second] = nodes.map((node) =>
          node.getBoundingClientRect(),
        );
        return Math.abs(second.x - first.right);
      }),
    )
    .toBeLessThan(2);
  const box = await trigger.boundingBox(),
    panel = await popup.boundingBox();
  expect(Math.abs(box!.y + box!.height - panel!.y)).toBeLessThan(2);
  await page.keyboard.press("ArrowRight");
  const selectedName = await groups
    .nth(1)
    .getByRole("option")
    .first()
    .innerText();
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Применить", exact: true }).click();
  expect(new URL(page.url()).searchParams.get("subcategory")).toBe(
    selectedName,
  );
  await page.goto("/admin/articles");
  await page
    .getByRole("button", { name: "Действия со статьёй", exact: true })
    .click();
  await expect(page.locator(".article-actions-guide")).toBeVisible();
  await expect(page.locator(".article-actions-guide svg")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(page.locator(".article-actions-guide")).toBeHidden();
});

test("inline cover, source counter and dirty navigation retain article state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(await editorPath(page));
  await expect(page.locator(".tiptap")).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Разделы статьи" })
      .getByRole("button", { name: "Публикация" }),
  ).toHaveCount(0);
  const headings = await page
    .locator(".article-editor-main section[aria-labelledby]")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-labelledby")),
    );
  expect(headings).toEqual([
    "story-details-heading",
    "cover-image-heading",
    "article-body-heading",
  ]);
  const slug = await page.locator("#article-slug").inputValue();
  const date = await page.locator('input[name="publishedAt"]').inputValue();
  const content = await page.locator('input[name="contentJson"]').inputValue();
  await page.locator("#article-title").fill("Local unsaved preview title");
  await expect(page.locator("#article-slug")).toHaveValue(slug);
  const workspace = page.locator(".inline-cover-workspace");
  await workspace
    .getByRole("button", { name: "Предпросмотр", exact: true })
    .click();
  await expect(page.locator("#inline-cover-context")).toContainText(
    "Local unsaved preview title",
  );
  await workspace.getByRole("button", { name: "Соцсети", exact: true }).click();
  await expect(workspace.locator(".inline-cover-image")).toHaveAttribute(
    "data-cover-placement",
    "socialShare",
  );
  await expect(
    page.locator('#inline-cover-context [data-cover-placement="socialShare"]'),
  ).toBeVisible();
  await workspace
    .getByRole("button", { name: "Кадрировать", exact: true })
    .click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page
    .getByRole("group", { name: "Источник счётчика" })
    .getByRole("button", { name: /Вручную/ })
    .click();
  await page.locator("#article-manual-views").fill("321");
  await page.getByRole("link", { name: "Статьи", exact: true }).first().click();
  await expect(
    page.getByRole("dialog", { name: "Выйти из редактора?" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#article-title")).toHaveValue(
    "Local unsaved preview title",
  );
  await expect(page.locator('input[name="publishedAt"]')).toHaveValue(date);
  await expect(page.locator('input[name="contentJson"]')).toHaveValue(content);
  await page.screenshot({
    path: `${artifacts}/inline-cover-interaction.png`,
    fullPage: true,
  });
});

test("analytics reuse source totals, preserve periods and reject anonymous access", async ({
  page,
  request,
}) => {
  for (const route of [
    "/admin/analytics/articles",
    "/admin/analytics/advertising",
    "/admin/analytics/subscriptions",
    "/admin/analytics/distribution",
    "/admin/analytics/editions",
  ]) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
  }
  for (const [source, target] of [
    ["/admin/articles?tab=statistics", "/admin/analytics/articles"],
    ["/admin/subscriptions", "/admin/analytics/subscriptions"],
    ["/admin/distributors", "/admin/analytics/distribution"],
  ]) {
    await page.goto(source);
    await expect(page.locator(".workspace-metrics").first()).toBeVisible();
    const expected = await page
      .locator(".workspace-metrics > div")
      .evaluateAll((nodes) =>
        Object.fromEntries(
          nodes.map((node) => [
            node.querySelector("dt")!.textContent,
            node.querySelector("dd")!.textContent,
          ]),
        ),
      );
    await page.goto(target);
    await expect(page.locator(".workspace-metrics").first()).toBeVisible();
    const actual = await page
      .locator(".workspace-metrics > div")
      .evaluateAll((nodes) =>
        Object.fromEntries(
          nodes.map((node) => [
            node.querySelector("dt")!.textContent,
            node.querySelector("dd")!.textContent,
          ]),
        ),
      );
    for (const [key, value] of Object.entries(expected))
      expect(actual[key]).toBe(value);
  }
  await page.goto("/admin/advertising?tab=analytics&days=7");
  await expect(page.locator(".ad-metrics")).toBeVisible();
  const source = await page
    .locator(".ad-metrics :is(dt, dd)")
    .allTextContents();
  await page.goto("/admin/analytics/advertising?days=7");
  await expect(page.locator(".ad-metrics")).toBeVisible();
  expect(
    await page.locator(".ad-metrics :is(dt, dd)").allTextContents(),
  ).toEqual(source);
  await page
    .getByRole("navigation", { name: "Разделы аналитики" })
    .getByRole("link", { name: "Посещаемость", exact: true })
    .click();
  await expect(page).toHaveURL(/analytics\?days=7/);
  await expect(
    page
      .getByRole("navigation", { name: "Разделы аналитики" })
      .locator("a svg"),
  ).toHaveCount(6);
});

test("major layouts and open menus reflow at all required widths", async ({
  page,
}) => {
  test.setTimeout(360000);
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(`${page.url()}: ${error.message}`),
  );
  const article = await editorPath(page);
  const routes = [
    "/admin",
    "/admin/articles",
    "/admin/articles?view=grid",
    article,
    "/admin/articles/new",
    "/admin/advertising",
    "/admin/advertising/new",
    "/admin/site-layout",
    "/admin/site-layout?view=typography",
    "/admin/site-layout?view=navigation",
    "/admin/subscriptions",
    "/admin/distributors",
    "/admin/analytics",
    ...[
      "articles",
      "advertising",
      "subscriptions",
      "distribution",
      "editions",
    ].map((section) => `/admin/analytics/${section}`),
  ];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        `${route} at ${width}`,
      ).toBeLessThanOrEqual(1);
      if (route === "/admin/articles" && width < 768) {
        const title = await page
          .locator(".article-library-story > div:last-child")
          .first()
          .boundingBox();
        expect(
          title!.width,
          "Mobile article title has readable line length",
        ).toBeGreaterThan(140);
      }
      await page.screenshot({
        path: `${artifacts}/${route.replace(/[^a-z0-9]+/gi, "-").slice(0, 95)}-${width}.png`,
        fullPage: true,
      });
    }
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact || ""),
      ),
      route,
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test("touch categories expose children without hover", async ({
  page,
  browser,
}) => {
  const context = await browser.newContext({
    storageState: await page.context().storageState(),
    viewport: { width: 375, height: 900 },
    hasTouch: true,
  });
  const touch = await context.newPage();
  await touch.goto("/admin/articles");
  await touch.getByRole("combobox", { name: "Категория", exact: true }).tap();
  await touch.getByRole("option", { name: "Fashion", exact: true }).tap();
  const child = touch
    .getByRole("listbox")
    .getByRole("group")
    .nth(1)
    .getByRole("option")
    .first();
  await expect(child).toBeVisible();
  await child.tap();
  await expect(touch.getByRole("listbox")).toBeHidden();
  expect(
    await touch.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
  await context.close();
});

test("campaign targets compose and video fields retain unsaved input", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // A skewed browser clock must not change the server-rendered draft schedule.
  await page.clock.setFixedTime(new Date("2030-01-01T00:00:00Z"));
  await page.goto("/admin/advertising/new");
  const targets = page.getByRole("group", { name: "Страницы показа" });
  await expect(
    targets.getByRole("button", { name: "Все страницы", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await targets.getByRole("button", { name: "Главная", exact: true }).click();
  await expect(
    targets.getByRole("button", { name: "Все страницы", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(
    targets.getByRole("button", { name: "Категории", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    targets.getByRole("button", { name: "Статьи", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await targets
    .getByRole("button", { name: "Все страницы", exact: true })
    .click();
  await expect(
    targets.getByRole("button", { name: "Главная", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const format = page.getByRole("combobox", { name: "Формат", exact: true });
  await format.click();
  await page.getByRole("option", { name: "Видео", exact: true }).click();
  await page
    .getByLabel("Расшифровка видео", { exact: true })
    .fill("Local unsaved transcript");
  await format.click();
  await page
    .getByRole("option", { name: "Между разделами", exact: true })
    .click();
  await expect(
    page.getByLabel("Расшифровка видео", { exact: true }),
  ).toHaveCount(0);
  await format.click();
  await page.getByRole("option", { name: "Видео", exact: true }).click();
  await expect(
    page.getByLabel("Расшифровка видео", { exact: true }),
  ).toHaveValue("Local unsaved transcript");
  const readiness = page.locator(".campaign-readiness-groups details").first();
  await readiness.locator("summary").click();
  await expect(readiness.locator("ul")).toBeVisible();
  await readiness
    .getByRole("button", { name: "Исправить", exact: true })
    .click();
  await expect(page.locator("#campaign-section-identity")).toBeFocused();
  expect(errors).toEqual([]);
});

test("overview badge contrast and opened category panels survive responsive layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const row = page.locator(".overview-desk-row").first();
  const badge = row.locator(".category-pill");
  const before = await badge.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await row.hover();
  const after = await badge.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  expect(after).not.toBe(before);
  await page.mouse.move(0, 0);
  await row.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(row).toBeFocused();
  expect(
    await badge.evaluate((node) => getComputedStyle(node).backgroundColor),
  ).toBe(after);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/admin/articles");
    const trigger = page.getByRole("combobox", {
      name: "Категория",
      exact: true,
    });
    await trigger.click();
    await page.getByRole("option", { name: "Fashion", exact: true }).hover();
    const popup = page.getByRole("listbox");
    const bounds = await popup.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact || ""),
      ),
    ).toEqual([]);
    await page.screenshot({
      path: `${artifacts}/open-categories-${width}.png`,
      fullPage: true,
    });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
});
