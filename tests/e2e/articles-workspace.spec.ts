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
  throw new Error("Use an explicit disposable localhost _test database.");
const sql = postgres(database, { max: 1 });
const artifacts = "test-results/articles-workspace";
const draftId = "82000000-0000-4000-8000-000000000001";
const publishedId = "82000000-0000-4000-8000-000000000005";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function reflow(page: Page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
}
test.beforeAll(async () => {
  await mkdir(artifacts, { recursive: true });
  for (let i = 1; i <= 24; i++) {
    const id = `82000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
    const status = i < 5 ? "draft" : "published";
    await sql`insert into articles (id,title,slug,category,author,description,cover_image,tags,status,published_at,views,manual_views,view_count_mode,content_json,updated_at) values (${id}, ${i === 1 ? "Local editorial draft" : i === 5 ? "A professional perspective on beauty, technique and the people shaping the industry" : `Local article fixture ${i}`}, ${`local-article-${i}`}, ${i % 2 ? "Beauty" : "Fashion"}, 'Local test editor', 'A local-only article fixture for browser verification.', ${i === 1 ? null : sql.json({ src: "/images/journal-bg.webp", alt: "Magazine cover test fixture" })}, ${["local-review", i === 2 ? "unique-tag" : "general"]}, ${status}, ${status === "published" ? new Date("2025-09-01T12:00:42.123Z") : null}, ${i * 17}, ${i * 100}, ${i === 5 ? "manual" : "actual"}, ${sql.json({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "A local article body for browser verification." }] }] })}, ${new Date(Date.now() - i * 86400000)}) on conflict(id) do update set title=excluded.title, slug=excluded.slug, published_at=excluded.published_at`;
  }
});
test.afterAll(async () => {
  await sql.end();
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`article library, editor and ad pills reflow at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await login(page);
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, path, ready] of [
      ["list", "/admin/articles", ".article-library-table"],
      ["grid", "/admin/articles?view=grid", ".article-library-grid"],
      [
        "statistics",
        "/admin/articles?tab=statistics&sort=views",
        ".article-library-metrics",
      ],
      ["editor", `/admin/articles/${publishedId}/edit`, ".tiptap"],
      ["advertising", "/admin/advertising", ".ad-status-filters"],
    ]) {
      await page.goto(path);
      await expect(page.locator(ready)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await reflow(page);
      await page.screenshot({
        path: `${artifacts}/${name}-${width}.png`,
        fullPage: true,
      });
      if (width === 375 || width === 1440) {
        const audit = await new AxeBuilder({ page }).analyze();
        await writeFile(
          `${artifacts}/${name}-${width}-axe.json`,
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

test("search, status counts, pagination and editor return preserve the URL", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles?view=grid&category=Fashion");
  await page.getByLabel("Title, author or tag").fill("unique-tag");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page).toHaveURL(/view=grid/);
  await expect(page).toHaveURL(/category=Fashion/);
  await expect(page.locator(".article-library-card")).toHaveCount(1);
  await page.locator(".article-library-card h2 a").click();
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("Local article fixture 2");
  await page.getByRole("link", { name: "Back to articles" }).click();
  await expect(page).toHaveURL(/q=unique-tag/);
  await expect(page.locator(".article-library-card")).toHaveCount(1);
  await page
    .getByLabel("Title, author or tag")
    .fill("no-matching-article-82734");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No matching stories" }),
  ).toBeVisible();
  await page.goto("/admin/articles?page=999&sort=title");
  await expect(
    page.getByRole("navigation", { name: "Article pagination" }),
  ).toContainText("Page 2 of 2");
  await page.getByRole("link", { name: "Previous", exact: true }).click();
  await expect(page).toHaveURL(/sort=title/);
  await expect(
    page.getByRole("navigation", { name: "Article pagination" }),
  ).toContainText("Page 1 of 2");
});

test("live preview, focus mode, crop controls and unsaved dialog preserve editing", async ({
  page,
}) => {
  await login(page);
  await page.goto(`/admin/articles/${publishedId}/edit`);
  await expect(page.getByLabel("Publish date (UTC)")).toHaveValue(
    "2025-09-01T12:00",
  );
  expect(
    await page.locator("input[type=hidden][name=publishedAt]").inputValue(),
  ).toBe("2025-09-01T12:00:42.123Z");
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill("A changed local headline");
  await expect(
    page.getByRole("textbox", { name: "URL slug", exact: true }),
  ).toHaveValue("local-article-5");
  await expect(page.locator(".article-draft-content > h2")).toHaveText(
    "A changed local headline",
  );
  await page
    .getByRole("button", { name: "Expand preview", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Draft preview" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Mobile", exact: true }).click();
  await dialog.getByRole("button", { name: "Card", exact: true }).click();
  await expect(
    dialog.locator('[data-cover-placement="storyCard"]'),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Expand preview", exact: true }),
  ).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
  await page.getByRole("button", { name: "Focus mode", exact: true }).click();
  await expect(page.locator(".article-editor-aside")).toBeHidden();
  await expect(page.locator(".tiptap")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".article-editor-aside")).toBeVisible();
  await page.getByRole("button", { name: "Adjust cover framing" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Back to articles" }).click();
  await expect(
    page.getByRole("dialog", { name: "Leave this edit?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Keep editing" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("A changed local headline");
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});

test("draft save, server rejection and private preview retain content and measurements", async ({
  page,
  context,
  browser,
}) => {
  await login(page);
  await page.goto(
    `/admin/articles/${draftId}/edit?returnTo=${encodeURIComponent("/admin/articles?status=draft&view=grid")}`,
  );
  const [before] = await sql`select * from articles where id=${draftId}`;
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill("Local edited draft");
  await page
    .getByRole("button", { name: "Update draft", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/saved=1/);
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("Local edited draft");
  const [after] = await sql`select * from articles where id=${draftId}`;
  expect(after.slug).toBe(before.slug);
  expect(after.views).toBe(before.views);
  expect(after.content_json).toEqual(before.content_json);
  expect(after.published_at).toEqual(before.published_at);
  await expect(
    page.getByRole("link", { name: "Back to articles" }),
  ).toHaveAttribute("href", "/admin/articles?status=draft&view=grid");
  await page
    .getByRole("textbox", { name: "URL slug", exact: true })
    .fill("local-article-2");
  await page
    .getByRole("button", { name: "Update draft", exact: true })
    .first()
    .click();
  await expect(page.locator("#article-slug-error")).toContainText(
    "already in use",
  );
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("Local edited draft");
  await page
    .getByRole("textbox", { name: "URL slug", exact: true })
    .fill("local-article-1");
  await page.getByRole("button", { name: "Preview current draft" }).click();
  const link = page.getByRole("link", { name: "Open private preview" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  const preview = await context.newPage();
  const response = await preview.goto(href!);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(
    preview.getByRole("heading", { name: "Local edited draft", exact: true }),
  ).toBeVisible();
  const anonymous = await browser.newContext();
  const anon = await anonymous.newPage();
  await anon.goto(new URL(href!, page.url()).href);
  await expect(anon).toHaveURL(/\/admin\/login/);
  await anonymous.close();
  await preview.close();
});

test("new draft validation, save and measured/manual view settings", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles/create");
  await page
    .getByRole("button", { name: "Save draft", exact: true })
    .first()
    .click();
  await expect(page.locator("#article-title-error")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toBeFocused();
  const title = `Local create verification ${Date.now()}`;
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill(title);
  await page
    .getByRole("textbox", { name: "Author", exact: true })
    .fill("Local editor");
  await page
    .locator(".tiptap")
    .fill("A local draft body used only for workflow verification.");
  await page
    .getByRole("button", { name: "Save draft", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/admin\/articles\/[\w-]+\/edit/);
  const id = new URL(page.url()).pathname.split("/")[3];
  try {
    await expect(
      page.getByRole("textbox", { name: "Headline", exact: true }),
    ).toHaveValue(title);
    await page.getByRole("combobox", { name: "Display views from" }).click();
    await page
      .getByRole("option", { name: "Manual views", exact: true })
      .click();
    await page.getByLabel("Manual view count", { exact: true }).fill("123");
    await page.getByRole("button", { name: "Save view settings" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /saved/i }),
    ).toBeVisible();
    const [saved] =
      await sql`select status,views,manual_views,view_count_mode from articles where id=${id}`;
    expect(saved).toMatchObject({
      status: "draft",
      views: "0",
      manual_views: "123",
      view_count_mode: "manual",
    });
  } finally {
    await sql`delete from articles where id=${id}`;
  }
});

test("preview connection failure keeps the draft and offers retry", async ({
  page,
}) => {
  await login(page);
  await page.goto(`/admin/articles/${draftId}/edit`);
  await page
    .getByRole("textbox", { name: "Headline", exact: true })
    .fill("Unsaved preview recovery");
  await page.route("**/admin/articles/**/edit", (route) =>
    route.request().method() === "POST"
      ? route.abort("failed")
      : route.continue(),
  );
  await page.getByRole("button", { name: "Preview current draft" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Preview could not be loaded" }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Headline", exact: true }),
  ).toHaveValue("Unsaved preview recovery");
  await expect(
    page.getByRole("button", { name: "Preview current draft" }),
  ).toBeEnabled();
});
