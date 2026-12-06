import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";
import AxeBuilder from "@axe-core/playwright";
import { DEFAULT_LAYOUT } from "../../features/site-layout/lib/registry";
import { mkdir } from "node:fs/promises";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Disposable local _test database required");
const sql = postgres(database, { max: 1 });
const id = "94000000-0000-4000-8000-000000000001";
const draftId = "94000000-0000-4000-8000-000000000010";
test.use({ actionTimeout: 15000, navigationTimeout: 30000 });
const artifact = "test-results/editorial-improvements";
const fixtureImage = new URL(
  "/images/journal-bg.webp",
  process.env.JOURNAL_TEST_URL || "http://localhost:3108",
).href;
async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Пароль", { exact: true }).fill("journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
test.beforeAll(async () => {
  await mkdir(artifact, { recursive: true });
  await sql`delete from journal_category_settings where name='Local desk'`;
  await sql`update site_page_layouts set draft=${sql.json(DEFAULT_LAYOUT)}, published=${sql.json(DEFAULT_LAYOUT)} where page_key='home'`;
  await sql`insert into subscriptions(id,type,status,delivery_status,email,first_name,last_name,organization_name,organization_type,address_line1,city,state,zip_code,copies) values
    ('95000000-0000-4000-8000-000000000001','individual','pending','prepare','reader@example.test','Local','Reader',null,null,null,null,null,null,null),
    ('95000000-0000-4000-8000-000000000002','salon','active','prepare','salon@example.test',null,null,'Local verification salon','salon','123 Test Lane','Los Angeles','CA','90001',5)
    on conflict(id) do update set status=excluded.status,delivery_status='prepare'`;
  for (let i = 1; i <= 12; i++) {
    const key = `94000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
    const body = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            src: fixtureImage,
            alt: "Local test image",
            width: 1200,
            height: 800,
            wrap: "left",
          },
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Local fixture for text wrapping. ".repeat(20),
            },
          ],
        },
      ],
    };
    await sql`insert into articles(id,title,slug,category,author,description,cover_image,tags,status,published_at,content_json,views,created_at,updated_at) values(${key},${`Local editorial article ${i}`},${`local-editorial-${i}`},'Beauty','Local test editor','Local fixture description for checking the editorial hierarchy.',${sql.json({ src: "/images/journal-bg.webp", alt: "Local test cover" })},${i < 9 ? ["Skincare", "Popular"] : ["Occasional"]},${i < 10 ? "published" : "draft"},'2025-06-01',${sql.json(body)},23,'2024-01-01','2026-01-01') on conflict(id) do update set manual_views=0,view_count_mode='actual',updated_at='2026-01-01',content_json=excluded.content_json,cover_image=excluded.cover_image,tags=excluded.tags`;
  }
  await sql`update articles set cover_image=null,tags=ARRAY['Skincare','Popular'] where id=${draftId}`;
  await sql`insert into journal_category_settings(name,color,subcategories,subcategory_colors) values('Beauty','#8a3658','["Skincare"]','{"Skincare":"#395d85"}') on conflict(name) do update set subcategories=excluded.subcategories,subcategory_colors=excluded.subcategory_colors`;
});
test.afterAll(async () => {
  await sql.end();
});
test("quiet views autosave, invalid values, source selection and created dates", async ({
  page,
}) => {
  await login(page);
  await page.goto(
    "/admin/articles?q=Local%20editorial%20article%201&sort=title",
  );
  const row = page.locator("tbody tr").filter({
    has: page.getByRole("link", {
      name: "Local editorial article 1",
      exact: true,
    }),
  });
  const manual = row.getByRole("button", {
    name: "Использовать заданные просмотры",
  });
  await manual.click();
  await expect(manual).toHaveAttribute("aria-pressed", "true");
  await expect(row.locator(".article-view-control")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  await manual.click();
  await row.getByLabel("Заданные просмотры", { exact: true }).fill("3210");
  await expect
    .poll(async () => {
      const [r] = await sql`select manual_views from articles where id=${id}`;
      return Number(r.manual_views);
    })
    .toBe(3210);
  await expect(row.locator(".article-view-control")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  await row.getByLabel("Заданные просмотры", { exact: true }).fill("-2");
  await expect(row.getByRole("alert")).toBeVisible();
  const [r] =
    await sql`select manual_views,author,published_at from articles where id=${id}`;
  expect(Number(r.manual_views)).toBe(3210);
  expect(r.author).toBe("Local test editor");
  await row.getByLabel("Заданные просмотры", { exact: true }).press("Escape");
  await row
    .getByRole("button", { name: "Использовать измеренные просмотры" })
    .click();
  await page.getByRole("link", { name: "Создано", exact: true }).click();
  await expect(page).toHaveURL(/date=created/);
  await expect(row).toContainText("2024");
});
test("expired login opens a modal and retains unsaved editor input", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto(`/admin/articles/${id}/edit`);
  await page.locator("#article-title").fill("Unsaved local change");
  await context.clearCookies();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const modal = page.getByRole("dialog", { name: "Сессия истекла" });
  await expect(modal).toBeVisible();
  await modal.getByLabel("Пароль", { exact: true }).fill("wrong");
  await modal.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(modal).toContainText("Неверный пароль");
  await modal
    .getByLabel("Пароль", { exact: true })
    .fill("journal-local-review");
  await modal.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(modal).not.toBeVisible();
  await expect(page.locator("#article-title")).toHaveValue(
    "Unsaved local change",
  );
  expect((await page.request.get("/api/admin/session")).status()).toBe(200);
});
test("image wrapping, subcategory selection and tags ordered by usage", async ({
  page,
}) => {
  await login(page);
  await page.goto(`/admin/articles/${draftId}/edit`);
  await expect(
    page.getByRole("combobox", { name: "Подкатегория", exact: true }),
  ).toContainText("Skincare");
  await page.getByRole("combobox", { name: "Теги", exact: true }).click();
  const list = page.getByRole("listbox");
  await expect(list.getByRole("option").first()).toContainText(
    "Добавить новый тег",
  );
  await list.getByRole("option").first().click();
  await page.getByLabel("Новый тег", { exact: true }).fill("New local tag");
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Удалить тег New local tag" }),
  ).toBeVisible();
  const img = page.locator(".ProseMirror img").first();
  await page.locator(".ProseMirror p").last().click();
  await img.click({position:{x:2,y:2}});
  const toolbar = page.getByRole("toolbar", {name:"Настройки изображения"});
  const region = await img.boundingBox();
  const controls = await toolbar.boundingBox();
  expect(controls!.y).toBeGreaterThanOrEqual(region!.y);
  expect(controls!.y).toBeLessThan(region!.y+region!.height);
  await page.getByRole("button",{name:"Текст справа",exact:true}).click();
  await expect(img).toHaveAttribute("data-wrap","left");
  await page.getByRole("button", { name: "Текст слева", exact: true }).click();
  await expect(img).toHaveAttribute("data-wrap", "right");
  await page.getByRole("button", { name: "Отдельно", exact: true }).click();
  await expect(img).toHaveAttribute("data-wrap", "none");
  await page.getByRole("button",{name:"Узкая отдельная иллюстрация"}).click();
  await expect(img).toHaveAttribute("data-compact","true");
  await page.getByRole("button",{name:"Удалить изображение",exact:true}).click();
  await expect(img).toHaveCount(0);
  await page.locator(".ProseMirror").press("ControlOrMeta+z");
  await expect(img).toHaveAttribute("data-compact","true");
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .first()
    .click();
  await expect
    .poll(async () => {
      const [record] =
        await sql`select content_json from articles where id=${draftId}`;
      return record.content_json.content[0].attrs.wrap;
    })
    .toBe("none");
});
test("category creation, subcategory colors and articles context navigation", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/articles/categories");
  await expect(
    page.getByRole("navigation", { name: "Работа со статьями" }),
  ).toBeVisible();
  await page.getByLabel("Новая категория", { exact: true }).fill("Local desk");
  const add = page.getByRole("button", {
    name: "Добавить категорию",
    exact: true,
  });
  await add.click();
  await expect(page.getByRole("status")).toContainText("Сохранено");
  await page.getByRole("button", { name: /^Beauty/ }).click();
  await page
    .getByRole("combobox", { name: "Цвет подкатегории Skincare" })
    .click();
  await page.getByRole("option", { name: "#4c6443", exact: true }).click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Сохранено");
  const [r] =
    await sql`select subcategory_colors from journal_category_settings where name='Beauty'`;
  expect(r.subcategory_colors.Skincare).toBe("#4c6443");
});
test("font roles preview immediately and draft stays private", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/site-layout");
  await page
    .getByRole("combobox", { name: "Главный экран", exact: true })
    .click();
  await page.getByRole("option", { name: "Lora", exact: true }).click();
  await expect(page.locator(".typography-sample-hero h3")).toHaveCSS(
    "font-family",
    /lora/i,
  );
  await page.getByRole("button", { name: "Статья", exact: true }).click();
  await expect(page.locator(".typography-sample-article")).toBeVisible();
  const frame = page.frameLocator("iframe").first();
  await expect(frame.locator(".quiet-opening h1")).toHaveCSS(
    "font-family",
    /lora/i,
  );
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect
    .poll(async () => {
      const [record] =
        await sql`select draft from site_page_layouts where page_key='home'`;
      return record.draft.typography?.hero;
    })
    .toBe("lora");
  const publicPage = await page.context().newPage();
  await publicPage.goto("/");
  await expect(publicPage.locator(".quiet-opening h1")).not.toHaveCSS(
    "font-family",
    /lora/i,
  );
  await publicPage.close();
});
test("public lead has four side stories, submenu content, direct partner links and responsive pages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".lead-supporting .home-story")).toHaveCount(4);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const stories = page
    .locator(".desktop-navigation .navigation-item")
    .filter({ has: page.getByRole("link", { name: "Stories", exact: true }) })
    .first();
  await stories.hover();
  await stories.getByRole("link", { name: "Beauty", exact: true }).hover();
  await expect(
    stories.getByRole("link", { name: "Skincare", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".partner-website")).toHaveCount(3);
  await expect(
    page.getByRole("link", {
      name: "Visit Andreeva Consulting Inc",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://andreevaconsulting.org/");
  const partner = page.locator(".partner-website").first();
  await partner.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      partner
        .locator("img")
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
    )
    .toBe(true);
  await partner.hover();
  await expect(partner.locator(".partner-full-copy")).toHaveCSS("opacity", "1");
  await page
    .locator(".partner-gallery")
    .screenshot({ path: `${artifact}/partners-hover.png` });
  await login(page);
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "/admin",
      "/admin/articles",
      "/admin/subscriptions",
      "/admin/distributors",
      "/",
    ]) {
      await page.goto(route);
      await page.locator("h1").first().waitFor({ state: "visible" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await fits(page);
      await page.screenshot({
        path: `${artifact}/${route.replaceAll("/", "-") || "home"}-${width}.png`,
        fullPage: true,
      });
    }
  }
});

test("subscription delivery saves and populated admin pages remain accessible", async ({
  page,
}) => {
  await login(page);
  await page.goto("/admin/subscriptions?channel=physical");
  const row = page
    .locator("tbody tr")
    .filter({ hasText: "Local verification salon" });
  await row.getByRole("combobox", { name: "Доставка", exact: true }).click();
  await page.getByRole("option", { name: "Доставлено", exact: true }).click();
  await expect
    .poll(async () => {
      const [record] =
        await sql`select delivery_status from subscriptions where id='95000000-0000-4000-8000-000000000002'`;
      return record.delivery_status;
    })
    .toBe("completed");
  await expect(
    page.getByRole("navigation", { name: "Канал подписки" }).getByRole("link"),
  ).toHaveCount(2);
  for (const route of [
    "/admin/subscriptions?channel=physical",
    "/admin/subscriptions?channel=digital",
    "/admin/distributors",
    "/admin/articles",
    "/",
  ]) {
    await page.goto(route);
    await page.locator("h1").first().waitFor({ state: "visible" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await fits(page);
    }
  }
});

test("expired protected writes wait for login and resume after renewal", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto("/admin/articles?q=Local%20editorial%20article%202");
  const row = page.locator("tbody tr").filter({
    has: page.getByRole("link", {
      name: "Local editorial article 2",
      exact: true,
    }),
  });
  await expect(row).toBeVisible();
  await context.clearCookies();
  await row
    .getByRole("button", { name: "Использовать заданные просмотры" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Сессия истекла" });
  await expect(dialog).toBeVisible();
  const [before] =
    await sql`select view_count_mode from articles where id='94000000-0000-4000-8000-000000000002'`;
  expect(before.view_count_mode).toBe("actual");
  await dialog
    .getByLabel("Пароль", { exact: true })
    .fill("journal-local-review");
  await dialog.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect
    .poll(async () => {
      const [after] =
        await sql`select view_count_mode from articles where id='94000000-0000-4000-8000-000000000002'`;
      return after.view_count_mode;
    })
    .toBe("manual");
  const rejected = await page.request.post("/api/admin/session", {
    headers: { origin: "https://unrelated.example" },
    data: { password: "journal-local-review" },
  });
  expect(rejected.status()).toBe(403);
});
