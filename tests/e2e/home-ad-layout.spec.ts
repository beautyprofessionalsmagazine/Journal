import { expect, test, type Page } from "@playwright/test";
import { DEFAULT_LAYOUT } from "../../features/site-layout/lib/registry";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import type {
  Asset,
  CampaignInput,
} from "../../features/advertising/lib/model";

const url = process.env.LAYOUT_TEST_DATABASE_URL || "";
const base = process.env.JOURNAL_TEST_URL!;
test.use({ actionTimeout: 15000 });
test.skip(!url, "Requires a disposable database");
if (
  url &&
  (!["localhost", "127.0.0.1"].includes(new URL(url).hostname) ||
    !new URL(url).pathname.endsWith("_test"))
)
  throw Error("Local test database required");

test("Site Layout publishes header, standalone and integrated GIF placements", async ({
  page,
}) => {
  test.setTimeout(300000);
  const sql = postgres(url, { max: 1 });
  const active = await sql`select id from ad_campaigns where state='active'`;
  const previous =
    await sql`select * from site_page_layouts where page_key='home'`;
  const articleIds: string[] = [];
  const ids: string[] = [],
    assets: string[] = [];
  const revisions =
    await sql`select id from site_layout_revisions where page_key='home'`;
  const publish = async () => {
    await page
      .getByRole("button", { name: "Сохранить черновик", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Опубликовать", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Описание изменения").fill("Local placement check");
    await dialog
      .getByRole("button", { name: "Опубликовать", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
  };
  const visibleGif = async (reader: Page, selector: string) => {
    const unit = reader.locator(selector);
    await unit.scrollIntoViewIfNeeded();
    await expect(unit).toBeVisible();
    await expect(
      unit.getByRole("button", { name: "Play animation" }),
    ).toBeVisible();
    await unit.getByRole("button", { name: "Play animation" }).click();
    await expect
      .poll(() =>
        unit
          .locator("img")
          .evaluate(
            (img: HTMLImageElement) =>
              img.complete &&
              img.naturalWidth > 0 &&
              img.currentSrc.includes(".gif"),
          ),
      )
      .toBe(true);
    const before = await unit.locator(".ad-frame").screenshot();
    await expect
      .poll(async () =>
        Buffer.compare(before, await unit.locator(".ad-frame").screenshot()),
      )
      .not.toBe(0);
    await unit.getByRole("button", { name: "Pause animation" }).click();
  };
  try {
    await sql`update ad_campaigns set state='paused' where state='active'`;
    if (previous.length)
      await sql`update site_page_layouts set draft=${sql.json(DEFAULT_LAYOUT)},published=${sql.json(DEFAULT_LAYOUT)} where page_key='home'`;
    for (let i = 0; i < 18; i++) {
      const id = randomUUID();
      await sql`insert into articles(id,title,slug,category,author,description,tags,status,published_at,content_json)
        values(${id},'Placement test',${"placement-test-" + id},'Beauty','Local reviewer','Disposable placement fixture',${["Interview"]},'published',now(),${sql.json({ type: "doc", content: [] })})`;
      articleIds.push(id);
    }
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.goto("/admin/login");
    await page
      .getByLabel("Пароль", { exact: true })
      .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
    await page.getByRole("button", { name: "Войти", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);
    const upload = async (name: string) => {
      const r = await page.request.post("/api/advertising/upload", {
        headers: { origin: base },
        multipart: {
          file: {
            name,
            mimeType: "image/gif",
            buffer: await readFile("tests/fixtures/advertising/" + name),
          },
        },
      });
      expect(r.status(), await r.text()).toBe(200);
      const a = (await r.json()).asset as Asset;
      assets.push(a.id);
      return a.id;
    };
    const wide = await upload("velvet-section.gif");
    const top = await upload("velvet-top.gif"),
      mobile = await upload("velvet-top-mobile.gif");
    {
      const data: CampaignInput = {
        name: "Local layout check",
        advertiser: "Local layout review",
        alt: "Local placement verification",
        destination: "https://example.com",
        cta: "View",
        format: "top",
        paid: true,
        pages: ["home"],
        slots: [],
        categories: [],
        articleIds: [],
        rotationSeconds: 25,
        rotationOrder: 1,
        wideAssetId: wide,
        desktopAssetId: top,
        mobileAssetId: mobile,
        posterAssetId: null,
        captionAssetId: null,
        creativeReviewed: true,
        meaningfulAudio: false,
        transcript: "",
        startsAt: new Date(Date.now() - 60000).toISOString(),
        endsAt: null,
        priority: 100,
        countdown: false,
      };
      const [entry] =
        await sql`insert into ad_campaigns(state,data) values('active',${sql.json(data)}) returning id`;
      ids.push(entry.id);
    }
    const reader = await page.context().newPage();
    await reader.emulateMedia({ reducedMotion: "reduce" });
    await reader.goto("/");
    await expect(reader.locator('[data-ad-slot="top"]')).toBeVisible();
    await page.goto("/admin/site-layout");
    await expect(
      page
        .frameLocator('iframe[title="Главная live preview"]')
        .locator(".velvet-opening"),
    ).toBeVisible();
    await page.getByLabel("Над шапкой главной").uncheck();
    const dialog = page.getByRole("dialog");
    await expect(
      page
        .locator(".composer-section-list li")
        .first()
        .locator(".composer-gap-action"),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Добавить рекламу после: О журнале" })
      .click();
    await expect(
      page.getByLabel("Автоматически после разделов"),
    ).not.toBeChecked();
    const row = page
      .locator(".composer-section-row")
      .filter({ hasText: "Отдельный рекламный блок" });
    await expect(row).toHaveCount(1);
    await publish();
    await reader.reload();
    await expect(reader.locator('[data-ad-slot="top"]')).toHaveCount(0);
    await visibleGif(reader, ".section-adPlacement .ad-unit");
    await page.getByRole("button", { name: "Удалить рекламу" }).click();
    await page
      .locator(".composer-select")
      .filter({ hasText: "Последние статьи" })
      .first()
      .click();
    await page
      .locator("#composer-inspector")
      .getByRole("button", { name: "Макет", exact: true })
      .click();
    await page.getByRole("button", { name: "Выбрать макет раздела" }).click();
    await dialog
      .getByRole("button", { name: "Подборка с рекламой внутри" })
      .click();
    await dialog
      .getByRole("button", { name: "Применить", exact: true })
      .click();
    await expect(
      page
        .frameLocator('iframe[title="Главная live preview"]')
        .locator(".integrated-stories .ad-unit"),
    ).toBeVisible();
    await reader.reload();
    await expect(reader.locator(".integrated-stories")).toHaveCount(0);
    await publish();
    for (const width of [375, 1440]) {
      await reader.setViewportSize({ width, height: 900 });
      await reader.reload();
      await expect(reader.locator(".section-adPlacement")).toHaveCount(0);
      await visibleGif(
        reader,
        ".section-latestStories .integrated-stories .ad-unit",
      );
      await reader
        .locator(".integrated-stories .ad-unit")
        .screenshot({ path: test.info().outputPath(`in-feed-${width}.png`) });
    }
    await page.getByLabel("Над шапкой главной").check();
    await publish();
    await reader.reload();
    await expect(reader.locator('[data-ad-slot="top"]')).toBeVisible();
    await expect(reader.locator(".integrated-stories .ad-unit")).toBeVisible();
  } finally {
    if (ids.length) {
      await sql`delete from ad_events where campaign_id in ${sql(ids)}`;
      await sql`delete from ad_campaigns where id in ${sql(ids)}`;
    }
    if (assets.length) {
      await sql`delete from ad_asset_names where asset_id in ${sql(assets)}`;
      await sql`delete from ad_assets where id in ${sql(assets)}`;
    }
    if (articleIds.length)
      await sql`delete from articles where id in ${sql(articleIds)}`;
    if (revisions.length)
      await sql`delete from site_layout_revisions where page_key='home' and id not in ${sql(revisions.map((r) => r.id))}`;
    else await sql`delete from site_layout_revisions where page_key='home'`;
    if (previous.length)
      await sql`update site_page_layouts set ${sql(previous[0])} where page_key='home'`;
    else await sql`delete from site_page_layouts where page_key='home'`;
    if (active.length)
      await sql`update ad_campaigns set state='active' where id in ${sql(active.map((c) => c.id))}`;
    await sql.end();
  }
});
