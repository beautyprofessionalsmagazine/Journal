import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import postgres from "postgres";
import { mkdir } from "node:fs/promises";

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
const fixtureId = (n: number) =>
  `87000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
let layouts: postgres.RowList<postgres.Row[]>;
const widths = [320, 375, 768, 1024, 1440];
const output = "test-results/velvet-identity";
test.setTimeout(240000);
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
async function capture(page: Page, name: string) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    await Promise.race([
      Promise.all(
        Array.from(document.images)
          .filter((image) => !image.closest("dialog"))
          .map((image) => image.decode().catch(() => {})),
      ),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
    scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
}
async function login(page: Page) {
  await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Пароль", { exact: true }).fill("journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
test.beforeAll(async () => {
  await mkdir(output, { recursive: true });
  layouts = await sql`select * from site_page_layouts where page_key='home'`;
  await sql`delete from site_page_layouts where page_key='home'`;
  for (let i = 1; i <= 18; i++) {
    const category = ["Fashion", "Beauty", "Culture", "Living"][(i - 1) % 4];
    await sql`insert into articles(id,title,slug,category,author,description,cover_image,tags,status,published_at,content_json)
      values(${fixtureId(i)},${`Local review: editorial perspective ${i}`},${`velvet-identity-${i}`},${category},'Local review author','Disposable browser verification content. Never published to production.',${sql.json({ src: `/images/velvet/${category.toLowerCase()}.webp`, alt: "Local review illustration" })},${i <= 5 ? [] : ["Interview"]},'published',${new Date(Date.UTC(2026, 10, 20 - i)).toISOString()},${sql.json({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Local review content for responsive verification." }] }] })})
      on conflict (id) do nothing`;
  }
});
test.afterAll(async () => {
  await sql`delete from articles where id in ${sql(Array.from({ length: 18 }, (_, i) => fixtureId(i + 1)))}`;
  await sql`delete from site_page_layouts where page_key='home'`;
  if (layouts?.length) await sql`insert into site_page_layouts ${sql(layouts)}`;
  await sql.end();
});
for (const width of widths) {
  test(`public identity and reflow at ${width}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, route] of [
      ["home", "/"],
      ["articles", "/articles"],
      ["category", "/category/beauty"],
      ["about", "/about"],
      ["advertise", "/advertise"],
    ]) {
      const response = await page.goto(route, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      await fits(page);
      if (name === "home") {
        await expect(page.locator(".journal-masthead .logo-link img")).toBeVisible();
        const hero = page.locator(".velvet-opening");
        const header = page.locator(".journal-masthead .site-header");
        await expect.poll(async () =>
          Math.abs((await hero.boundingBox())!.y - (await header.boundingBox())!.y),
        ).toBeLessThan(1);
        const divider = page.locator(".section-latestStories .fitted-section-title");
        await expect.poll(() => divider.evaluate((heading) => {
          const textWidth = heading.firstElementChild!.getBoundingClientRect().width;
          const tracking = parseFloat(getComputedStyle(heading).letterSpacing);
          return Math.abs(textWidth - tracking - document.documentElement.clientWidth);
        })).toBeLessThan(1);
        await expect(page.locator(".perspectives-center .story-deck")).toHaveCSS("display", "block");
        await expect(page.locator(".velvet-opening h1")).toHaveText(
          "Let’s grow the beauty together",
        );
        expect(
          await page
            .locator(".velvet-opening h1")
            .evaluate((e) => getComputedStyle(e).fontFamily),
        ).toContain("bricolage");
        expect(
          await page
            .locator(".home-story h3")
            .first()
            .evaluate((e) => getComputedStyle(e).fontFamily),
        ).toContain("bricolage");
        const sections = await page
          .locator(".editorial-home [data-section-type]")
          .evaluateAll((els) =>
            els.map((e) => e.getAttribute("data-section-type")),
          );
        expect(sections.slice(0, 5)).toEqual([
          "hero",
          "aboutMagazine",
          "coverInterview",
          "latestStories",
          "professionalTopics",
        ]);
        if (width <= 900) {
          const copy = await page.locator(".velvet-opening-copy").boundingBox();
          const art = await page.locator(".velvet-opening-art").boundingBox();
          expect(art!.y).toBeLessThanOrEqual(copy!.y + 1);
          expect(art!.y + art!.height).toBeGreaterThan(copy!.y + copy!.height);
        }
        await capture(page, `home-${width}`);
        if (width === 320 || width === 1440) {
          const audit = await new AxeBuilder({ page })
            .include(".site-shell")
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze();
          expect(
            audit.violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          ).toEqual([]);
        }
      }
    }
    await page.goto("/articles", { waitUntil: "domcontentloaded" });
    const article = page
      .locator(".article-card h2 a, .article-card h3 a")
      .first();
    await article.click();
    await expect(page.locator(".article-headline")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await fits(page);
    await capture(page, `article-${width}`);
  });
  test(`admin identity and layout preview at ${width}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 1000 });
    await login(page);
    for (const [name, route] of [
      ["overview", "/admin"],
      ["library", "/admin/articles"],
      ["layout", "/admin/site-layout"],
    ]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      await fits(page);
      expect(
        await page
          .locator("h1")
          .evaluate((e) => getComputedStyle(e).fontFamily),
      ).toContain("unbounded");
      if (name === "layout") {
        await expect(
          page.frameLocator('iframe[title="Главная live preview"]').locator(".velvet-opening h1"),
        ).toHaveText("Let’s grow the beauty together");
        const sectionsTab = page.getByRole("button", {
          name: "Разделы",
          exact: true,
        });
        if (width <= 760) {
          await expect(sectionsTab).toBeVisible();
          await sectionsTab.click();
          await expect(sectionsTab).toHaveAttribute("aria-pressed", "true");
        }
        await expect(
          page.locator('.composer-thumbnail[data-section-type="hero"]').first(),
        ).toBeVisible();
        await capture(page, `studio-${width}`);
      }
    }
  });
}
test("public navigation dialog keeps Escape and focus return", async ({
  page,
}) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  await menu.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(menu).toBeFocused();
});

test('load more appends published stories without repeating existing homepage stories',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const initial=await page.locator('.home-story h3 a').evaluateAll(links=>links.map(link=>(link as HTMLAnchorElement).pathname));
 await page.getByRole('button',{name:'Load more',exact:true}).click();
 await expect(page.locator('.more-stories .home-story').first()).toBeVisible();
 const added=await page.locator('.more-stories .home-story h3 a').evaluateAll(links=>links.map(link=>(link as HTMLAnchorElement).pathname));
 expect(added.length).toBeGreaterThan(0);expect(new Set(added).size).toBe(added.length);expect(added.some(path=>initial.includes(path))).toBe(false);
});
