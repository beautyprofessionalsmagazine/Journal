import { test, expect } from "@playwright/test";
import postgres from "postgres";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw new Error("Disposable localhost _test database required.");
const sql = postgres(database, { max: 1 });
test.afterAll(async () => {
  await sql.end();
});
test("compact counter saves with the article and preserves editorial fields", async ({
  page,
}) => {
  const [before] =
    await sql`select * from articles where id='93000000-0000-4000-8000-000000000001'`;
  expect(before, "Existing local review fixture is required").toBeTruthy();
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const count = String(Number(before.manual_views) + 1);
  try {
    // This pre-existing local fixture uses a relative image URL, which the
    // production article validator correctly rejects. Supply an absolute
    // localhost URL for the save test and restore the complete cover afterward.
    const cover = {
      ...before.cover_image,
      src: new URL(before.cover_image.src, process.env.JOURNAL_TEST_URL!).href,
    };
    await sql`update articles set cover_image=${sql.json(cover)} where id=${before.id}`;
    await page.goto(`/admin/articles/${before.id}/edit`);
    await page
      .getByRole("group", { name: "Источник счётчика" })
      .getByRole("button", { name: /Вручную/ })
      .click();
    await page
      .getByLabel("Заданное число просмотров", { exact: true })
      .fill(count);
    await page
      .locator(".article-editor-actions")
      .getByRole("button", { name: "Обновить публикацию", exact: true })
      .click();
    await expect(page).toHaveURL(/saved=1/);
    const [after] = await sql`select * from articles where id=${before.id}`;
    expect(after.view_count_mode).toBe("manual");
    expect(Number(after.manual_views)).toBe(Number(count));
    for (const key of [
      "id",
      "slug",
      "author",
      "title",
      "description",
      "published_at",
      "content_json",
      "tags",
      "category",
      "status",
      "views",
    ])
      expect(after[key], key).toEqual(before[key]);
    expect(after.cover_image.src).toBe(cover.src);
    expect(
      Object.keys(after.cover_image.settings.generatedImages),
    ).toHaveLength(5);
    await page.reload();
    await expect(
      page.getByLabel("Заданное число просмотров", { exact: true }),
    ).toHaveValue(count);
  } finally {
    await sql`update articles set manual_views=${before.manual_views}, view_count_mode=${before.view_count_mode}, cover_image=${sql.json(before.cover_image)}, updated_at=${before.updated_at} where id=${before.id}`;
  }
});
