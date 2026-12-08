import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
import { mkdir, writeFile } from "node:fs/promises";

const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error(
    "An explicit disposable localhost _test database is required.",
  );
const sql = postgres(database, { max: 1 });
const id = (n: number) =>
  `84000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const widths = [320, 375, 390, 768, 1024, 1280, 1440];
const directory = `test-results/public-editorial/${process.env.JOURNAL_TEST_BROWSER === "webkit" ? "webkit" : "chrome"}`;
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
async function capture(page: Page, name: string) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 50));
    }
    scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
    await Promise.race([
      Promise.all(
        Array.from(document.images)
          .filter((i) => !i.closest("dialog"))
          .map((i) => i.decode().catch(() => {})),
      ),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  });
  await page.waitForTimeout(850);
  await page.screenshot({ path: `${directory}/${name}.png`, fullPage: true });
}

test.beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  for (let i = 1; i <= 8; i++) {
    const category = i === 1 ? "Fashion" : i <= 3 ? "Culture" : "Beauty";
    const title =
      i === 1
        ? "Local preview: a very long editorial headline about the people, techniques and perspectives shaping a professional life in beauty"
        : `Local editorial verification story ${i}`;
    await sql`insert into articles(id,title,slug,category,author,description,cover_image,tags,status,published_at,content_json) values(${id(i)},${title},${`editorial-verification-${i}`},${category},'Local test author','Local-only verification content. Never published to production.',${sql.json({ src: "/images/editorial/voices.webp", alt: "Local verification image" })},${i === 1 ? ["Interview"] : []},'published','2026-01-02T12:34:56.789Z',${sql.json({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Local test text retained exactly." }] }] })}) on conflict(id) do update set title=excluded.title`;
  }
});
test.afterAll(async () => {
  await sql`delete from ad_events where campaign_id in (${id(101)},${id(102)})`;
  await sql`delete from ad_campaigns where id in (${id(101)},${id(102)})`;
  await sql`delete from ad_assets where id in (${id(201)},${id(202)},${id(203)},${id(204)})`;
  await sql`delete from articles where id in ${sql(Array.from({ length: 8 }, (_, i) => id(i + 1)))}`;
  await sql.end();
});

test("stable header, full-region Stories hover, touch menu, focus return and search", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await fits(page);
    expect(
      (await page
        .getByRole("button", { name: "Search articles", exact: true })
        .boundingBox())!.x,
    ).toBeLessThan(
      (await page
        .getByRole("button", { name: "Open menu", exact: true })
        .boundingBox())!.x,
    );
    await capture(page, `home-${width}`);
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "Explore the magazine" }),
    ).toBeVisible();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBe(true);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${directory}/menu-${width}.png` });
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  }
  const stories = page
    .locator(".desktop-navigation > ul > li")
    .filter({ has: page.locator('a[href="/articles"]') });
  await stories.locator('a[href="/articles"]').hover();
  await expect(stories.locator(".navigation-submenu")).toHaveAttribute(
    "data-open",
    "true",
  );
  await stories.locator(".navigation-submenu a").first().hover();
  await expect(stories.locator(".navigation-submenu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(stories.locator(".navigation-submenu")).toHaveAttribute(
    "data-open",
    "false",
  );
  await stories.locator('a[href="/articles"]').focus();
  await page.keyboard.press("ArrowDown");
  await expect(stories.locator(".navigation-submenu a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(stories.locator("button")).toBeFocused();
  const origin = await page
    .locator("#main-content")
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  for (const top of [5, 25, 45, 70, 90, 80, 20, 0]) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const header = document
            .querySelector(".adaptive-header")!
            .getBoundingClientRect();
          const hero = document
            .querySelector(".quiet-opening")!
            .getBoundingClientRect();
          return Math.abs(hero.top - header.bottom);
        }),
      )
      .toBeLessThan(1);
  }
  for (const top of [500, 900, 600, 1000, 700])
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
  await page.evaluate(() => scrollTo({ top: 1200, behavior: "instant" }));
  await expect
    .poll(() =>
      page
        .locator(".adaptive-header")
        .evaluate((el) => Math.round(el.getBoundingClientRect().height)),
    )
    .toBe(64);
  expect(
    await page
      .locator("#main-content")
      .evaluate((el) => el.getBoundingClientRect().top + scrollY),
  ).toBe(origin);
  await page.evaluate(() => scrollTo({ top: 800, behavior: "instant" }));
  await expect
    .poll(() =>
      page
        .locator(".adaptive-header")
        .evaluate((el) => Math.round(el.getBoundingClientRect().height)),
    )
    .toBe(64);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect
    .poll(() =>
      page
        .locator(".adaptive-header")
        .evaluate((el) => Math.round(el.getBoundingClientRect().height)),
    )
    .toBe(154);
  await page
    .getByRole("button", { name: "Search articles", exact: true })
    .click();
  await page.getByRole("searchbox").fill("Local editorial");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/articles\?q=Local/);
  expect(errors).toEqual([]);
});

test("About, category inventories, article and empty results reflow across all sizes", async ({
  page,
}) => {
  test.setTimeout(240000);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/about",
      "/category/fashion",
      "/category/culture",
      "/category/beauty",
      "/category/living",
      "/articles/editorial-verification-1",
    ]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toHaveCount(1);
      await fits(page);
      await capture(page, `${path.replaceAll("/", "-")}-${width}`);
    }
  }
  for (const [category, count] of [
    ["fashion", 1],
    ["culture", 2],
    ["beauty", 5],
    ["living", 0],
  ] as const) {
    await page.goto(`/category/${category}`);
    await expect(page.locator("#article-results .article-card")).toHaveCount(
      count,
    );
  }
  await page.goto("/articles?q=no-matching-local-story");
  await expect(
    page.getByText("No articles found", { exact: true }),
  ).toBeVisible();
});

test("partner disclosure, keyboard modal and reduced motion remain accessible", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const partner = page.locator(".partner-caption button").first();
  await partner.click();
  await expect(partner).toHaveAttribute("aria-expanded", "true");
  const more = page.locator(".partner-card-description button").first();
  await more.click();
  await expect(
    page.getByRole("dialog", {
      name: "International Beauty Professionals Association",
      exact: true,
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  const menuAudit = await new AxeBuilder({ page })
    .include(".navigation-dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  await writeFile(
    `${directory}/menu-axe.json`,
    JSON.stringify(menuAudit.violations, null, 2),
  );
  expect(menuAudit.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await page.goto("/articles/editorial-verification-1");
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  await writeFile(
    `${directory}/article-axe.json`,
    JSON.stringify(audit.violations, null, 2),
  );
  expect(audit.violations).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Copy link", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Print article", exact: true }),
  ).toBeVisible();
});

test("unsaved admin hero uses the public renderer at desktop, tablet and mobile widths", async ({
  page,
  context,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Пароль", { exact: true }).fill("journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto(`/admin/articles/${id(1)}/edit`);
  await page.locator(".article-live-disclosure > summary").click();
  const publicPage = await context.newPage();
  for (const [width, label] of [
    [1440, "Компьютер"],
    [768, "Планшет"],
    [375, "Телефон"],
  ] as const) {
    await page
      .locator(".article-live-toolbar")
      .getByRole("button", { name: label, exact: true })
      .click();
    await publicPage.setViewportSize({ width, height: 1100 });
    await publicPage.goto("/articles/editorial-verification-1");
    await publicPage.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.fonts.ready);
    const measure = (el: HTMLElement) => ({
      font: getComputedStyle(el).fontFamily,
      size: getComputedStyle(el).fontSize,
      width: getComputedStyle(el).width,
      lineHeight: getComputedStyle(el).lineHeight,
    });
    const live = await page
      .locator(".article-live-preview .article-headline")
      .evaluate(measure);
    const actual = await publicPage
      .locator(".article-headline")
      .evaluate(measure);
    expect(live).toEqual(actual);
    const liveCrop = await page
      .locator(".article-live-preview [data-cover-placement]")
      .first()
      .getAttribute("data-cover-placement");
    expect(liveCrop).toBe(
      await publicPage
        .locator(".article-cover [data-cover-placement]")
        .first()
        .getAttribute("data-cover-placement"),
    );
    await page
      .locator(".article-live-disclosure")
      .screenshot({ path: `${directory}/live-hero-${width}.png` });
  }
  await page
    .locator('input[name="title"]')
    .fill("Unsaved title updates in the actual hero");
  await expect(
    page.locator(".article-live-preview .article-headline"),
  ).toHaveText("Unsaved title updates in the actual hero");
  const [stored] = await sql`select title from articles where id=${id(1)}`;
  expect(stored.title).not.toBe("Unsaved title updates in the actual hero");
  expect(
    await page
      .locator('.article-editor-actions button[type="submit"]')
      .evaluate((el) => getComputedStyle(el).fontFamily),
  ).toMatch(/Inter/i);
  await publicPage.close();
});

test("shared checkbox keeps keyboard behavior and visible checked, mixed, invalid and disabled states", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await page.getByLabel("Пароль", { exact: true }).fill("journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/site-layout");
  const checkbox = page.locator("input.journal-checkbox:visible").first();
  const original = await checkbox.isChecked();
  await checkbox.focus();
  await page.keyboard.press("Space");
  expect(await checkbox.isChecked()).toBe(!original);
  expect(
    await checkbox.evaluate((el) => getComputedStyle(el).outlineStyle),
  ).not.toBe("none");
  await page.keyboard.press("Space");
  expect(await checkbox.isChecked()).toBe(original);
  // Exercise browser-only visual states without saving or changing the draft.
  const styles: Record<string, unknown> = {};
  for (const state of ["default", "checked", "mixed", "invalid", "disabled"]) {
    styles[state] = await checkbox.evaluate((el: HTMLInputElement, state) => {
      el.checked = state !== "default";
      el.indeterminate = state === "mixed";
      el.disabled = state === "disabled";
      el.setAttribute("aria-invalid", String(state === "invalid"));
      const style = getComputedStyle(el),
        mark = getComputedStyle(el, "::after");
      return {
        background: style.backgroundColor,
        outline: style.outlineStyle,
        opacity: style.opacity,
        mark: mark.opacity,
        transform: mark.transform,
      };
    }, state);
    await checkbox
      .locator("..")
      .screenshot({ path: `${directory}/checkbox-${state}.png` });
  }
  expect(styles.default).not.toEqual(styles.checked);
  expect(styles.checked).not.toEqual(styles.mixed);
  await expect(checkbox).toBeDisabled();
  await writeFile(
    `${directory}/checkbox-states.json`,
    JSON.stringify(styles, null, 2),
  );
});

test("advertising is absent without configuration and keeps dimensions through delayed and failed loads", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".ad-unit")).toHaveCount(0);
  await sql`insert into ad_assets(id,url,mime,width,height,bytes,kind) values(${id(201)},'/images/editorial/collective.webp','image/webp',970,90,1000,'static'),(${id(202)},'/images/editorial/collective.webp','image/webp',320,100,1000,'static') on conflict(id) do nothing`;
  const data = {
    name: "Local layout test",
    advertiser: "Local test only",
    format: "top",
    paid: true,
    destination: "https://example.com",
    alt: "Local test creative",
    cta: "Open test destination",
    desktopAssetId: id(201),
    mobileAssetId: id(202),
    posterAssetId: null,
    captionAssetId: null,
    meaningfulAudio: false,
    transcript: "",
    startsAt: "2020-01-01T00:00:00Z",
    endsAt: null,
    countdown: false,
    priority: 50,
    pages: ["home"],
    categories: [],
    articleIds: [],
    slots: ["top"],
    creativeReviewed: true,
  };
  await sql`insert into ad_campaigns(id,state,data) values(${id(101)},'active',${sql.json(data)})`;
  await sql`insert into ad_assets(id,url,mime,width,height,bytes,kind) values(${id(203)},'/images/editorial/collective.webp','image/webp',970,250,1000,'static'),(${id(204)},'/images/editorial/collective.webp','image/webp',300,250,1000,'static') on conflict(id) do nothing`;
  await sql`insert into ad_campaigns(id,state,data) values(${id(102)},'active',${sql.json({ ...data, format: "section", desktopAssetId: id(203), mobileAssetId: id(204), slots: [] })})`;
  for (const width of [375, 1440]) {
    for (const fail of [false, true]) {
      await page.setViewportSize({ width, height: 900 });
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/images/editorial/collective.webp", async (route) => {
        await gate;
        if (fail) await route.abort();
        else await route.continue();
      });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator(".ad-unit")).toHaveCount(2);
      const dimensions = await page
        .locator(".ad-frame")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().height),
        );
      release();
      if (fail)
        await expect(page.locator(".ad-unit").first()).toContainText(
          "Creative unavailable",
        );
      else
        await expect
          .poll(() =>
            page
              .locator(".ad-unit img")
              .first()
              .evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(0);
      expect(
        await page
          .locator(".ad-frame")
          .evaluateAll((nodes) =>
            nodes.map((n) => n.getBoundingClientRect().height),
          ),
      ).toEqual(dimensions);
      await fits(page);
      await page.screenshot({
        path: `${directory}/ads-${fail ? "failed" : "loaded"}-${width}.png`,
      });
      await page.unroute("**/images/editorial/collective.webp");
    }
  }
  // An image can fail before hydration installs its React error handler.
  let hydrate!: () => void;
  const scripts = new Promise<void>((resolve) => {
    hydrate = resolve;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await scripts;
    await route.continue();
  });
  await page.route("**/images/editorial/collective.webp", (route) =>
    route.abort(),
  );
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator(".ad-unit")).toHaveCount(2);
  await expect
    .poll(() =>
      page
        .locator(".ad-unit img")
        .first()
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth === 0,
        ),
    )
    .toBe(true);
  const beforeHydration = await page
    .locator(".ad-frame")
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);
  hydrate();
  await expect(page.locator(".ad-unit").first()).toContainText(
    "Creative unavailable",
  );
  expect(
    await page
      .locator(".ad-frame")
      .first()
      .evaluate((el) => el.getBoundingClientRect().height),
  ).toBe(beforeHydration);
  await page.unrouteAll({ behavior: "wait" });
  await sql`delete from ad_events where campaign_id in (${id(101)},${id(102)})`;
  await sql`delete from ad_campaigns where id in (${id(101)},${id(102)})`;
  await sql`delete from ad_assets where id in (${id(203)},${id(204)})`;
});

test("full-bleed hero, public English print requests and route motion", async ({
  page,
}) => {
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    const hero = await page.locator(".quiet-opening").boundingBox();
    expect(hero?.x).toBe(0);
    expect(hero?.width).toBe(
      await page.evaluate(() => document.documentElement.clientWidth),
    );
    await page.evaluate(() => document.fonts.ready);
    if (width >= 1024) {
      const fill = await page
        .locator(".section-latestStories .editorial-title")
        .evaluate((el) => {
          const text = document.createRange();
          text.selectNodeContents(el);
          return (
            text.getBoundingClientRect().width /
            el.getBoundingClientRect().width
          );
        });
      expect(fill).toBeGreaterThan(0.96);
      expect(fill).toBeLessThan(1.01);
    }
    const partnerHeading = page.locator(
      ".section-partners .information-heading h2",
    );
    await expect(partnerHeading).toHaveText("Our partners");
    expect(
      await partnerHeading.evaluate((el) =>
        parseFloat(getComputedStyle(el).fontSize),
      ),
    ).toBeLessThanOrEqual(46);
    await fits(page);
  }
  await page
    .getByRole("link", { name: "About the magazine", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/about$/);
  await expect
    .poll(() =>
      page
        .locator(".page-transition-curtain")
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .toBe("matrix(0, 0, 0, 1, 0, 0)");
  await expect(page.locator("main h1")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".quiet-opening")).toBeVisible();
  await page.goto("/subscribe");
  const form = page
    .locator("form")
    .filter({ has: page.locator("#subscription-email") });
  expect(await form.innerText()).not.toMatch(/[А-Яа-яЁё]/);
  await page
    .getByRole("button", { name: "Request salon copies", exact: true })
    .click();
  await expect(form.locator(":scope > [role=alert]")).toContainText(
    "Please check the highlighted fields.",
  );
  expect(await form.innerText()).not.toMatch(/[А-Яа-яЁё]/);
  await page.getByRole("tab", { name: /School \/ company/ }).click();
  await expect(
    page.getByRole("combobox", { name: "Organization type", exact: true }),
  ).toBeVisible();
  await fits(page);
  await page.getByRole("tab", { name: /Individual/ }).click();
  await expect(
    page.getByText("Email delivery is paused", { exact: true }),
  ).toBeVisible();
  expect(await page.locator("#subscription-panel").innerText()).not.toMatch(
    /[А-Яа-яЁё]/,
  );
});
