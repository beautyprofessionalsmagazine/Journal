import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";
import { readFile } from "node:fs/promises";
import type {
  Asset,
  CampaignInput,
} from "../../features/advertising/lib/model";
const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
)
  throw Error("Disposable local _test database required");
const sql = postgres(database, { max: 1 });
const base = process.env.JOURNAL_TEST_URL!;
const campaignIds: string[] = [],
  assetIds: string[] = [];
let active: { id: string }[] = [];
test.setTimeout(240000);
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
test.beforeAll(async () => {
  active = await sql`select id from ad_campaigns where state='active'`;
  await sql`update ad_campaigns set state='paused' where state='active'`;
});
test.afterAll(async () => {
  if (campaignIds.length) {
    await sql`delete from ad_events where campaign_id in ${sql(campaignIds)}`;
    await sql`delete from ad_audit where campaign_id in ${sql(campaignIds)}`;
    await sql`delete from ad_campaigns where id in ${sql(campaignIds)}`;
  }
  if (assetIds.length) {
    await sql`delete from ad_asset_names where asset_id in ${sql(assetIds)}`;
    await sql`delete from ad_assets where id in ${sql(assetIds)}`;
  }
  if (active.length)
    await sql`update ad_campaigns set state='active' where id in ${sql(active.map((c) => c.id))}`;
  await sql.end();
});
test("actual media uploads, saved previews and publication serve three horizontal assets at desktop and mobile sizes", async ({
  page,
}) => {
  await login(page);
  const assets: Record<string, Asset> = {};
  for (const [file, mime] of Object.entries({
    "top.gif": "image/gif",
    "top-mobile.gif": "image/gif",
    "section.gif": "image/gif",
    "rectangle.gif": "image/gif",
    "rectangle.png": "image/png",
    "rectangle.jpeg": "image/jpeg",
    "rectangle.webp": "image/webp",
    "rectangle.avif": "image/avif",
    "video.mp4": "video/mp4",
    "video.png": "image/png",
    "captions.vtt": "text/vtt",
  })) {
    const response = await page.request.post("/api/advertising/upload", {
      headers: { origin: base },
      multipart: {
        file: {
          name: `velvet-${file}`,
          mimeType: mime,
          buffer: await readFile(`tests/fixtures/advertising/velvet-${file}`),
        },
      },
    });
    expect(response.status(), await response.text()).toBe(200);
    assets[file] = (await response.json()).asset;
    assetIds.push(assets[file].id);
  }
  const bad = await page.request.post("/api/advertising/upload", {
    headers: { origin: base },
    multipart: {
      file: {
        name: "broken.gif",
        mimeType: "image/gif",
        buffer: Buffer.from("GIF89a corrupt"),
      },
    },
  });
  expect(bad.status()).toBe(400);
  await page.goto("/admin/advertising?tab=assets");
  const gifCard = page
    .locator(".ad-library-item")
    .filter({
      has: page.locator(`a[href$="&asset=${assets["section.gif"].id}"]`),
    });
  await gifCard.getByRole("button", { name: "Включить анимацию" }).click();
  await expect(gifCard.locator("img")).toHaveAttribute(
    "src",
    assets["section.gif"].url,
  );
  await gifCard
    .getByRole("button", { name: "Остановить предпросмотр" })
    .click();
  await expect(gifCard.locator("img")).toHaveAttribute(
    "src",
    assets["section.gif"].fallbackUrl!,
  );
  const data: CampaignInput = {
    name: "Local horizontal preview",
    advertiser: "Velvet local review",
    format: "top",
    paid: true,
    destination: "https://example.com",
    alt: "Velvet local advertising review",
    cta: "Explore",
    rotationSeconds: 25,
    rotationOrder: 0,
    wideAssetId: assets["section.gif"].id,
    desktopAssetId: assets["top.gif"].id,
    mobileAssetId: assets["top-mobile.gif"].id,
    posterAssetId: null,
    captionAssetId: null,
    meaningfulAudio: false,
    transcript: "",
    startsAt: new Date().toISOString(),
    endsAt: null,
    countdown: false,
    priority: 100,
    pages: ["home"],
    categories: [],
    articleIds: [],
    slots: ["top"],
    creativeReviewed: true,
  };
  const [record] =
    await sql`insert into ad_campaigns(state,data,draft) values('draft',${sql.json(data)},${sql.json(data)}) returning id`;
  const id = record.id as string;
  campaignIds.push(id);
  await page.goto(`/admin/advertising/${id}`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator("#name").fill(`${data.name} verified`);
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await sql`select draft from ad_campaigns where id=${id}`)[0].draft
          .name,
    )
    .toContain("verified");
  expect(
    (await sql`select draft from ad_campaigns where id=${id}`)[0].draft.slots,
  ).toEqual(data.slots);
  const preview = await page.request.get(
    `/admin/advertising/preview?id=${id}&page=home`,
  );
  expect(preview.status()).toBe(200);
  expect(await preview.text()).toContain(`data-campaign="${id}"`);
  const publicBefore = await page.request.get("/");
  expect(await publicBefore.text()).not.toContain(`data-campaign="${id}"`);
  await page
    .getByRole("button", { name: "Добавить в ротацию", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await sql`select state from ad_campaigns where id=${id}`)[0].state,
    )
    .toBe("active");
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const units = page.locator(`[data-campaign="${id}"]`);
    await expect(units).toHaveCount(2);
    for (const unit of await units.all()) {
      await unit.scrollIntoViewIfNeeded();
      const file =
        width === 375
          ? "top-mobile.gif"
          : (await unit.getAttribute("data-ad-slot")) === "top"
            ? "top.gif"
            : "section.gif";
      const chosen = assets[file];
      await expect
        .poll(() =>
          unit
            .locator("img")
            .evaluate((img: HTMLImageElement) => img.currentSrc),
        )
        .toContain(chosen.fallbackUrl!);
      await unit.getByRole("button", { name: "Play animation" }).click();
      await expect
        .poll(() =>
          unit
            .locator("img")
            .evaluate((img: HTMLImageElement) => img.currentSrc),
        )
        .toContain(chosen.url);
      const first = await unit.locator(".ad-frame").screenshot();
      await expect
        .poll(async () =>
          Buffer.compare(first, await unit.locator(".ad-frame").screenshot()),
        )
        .not.toBe(0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
  await page.goto("/admin/advertising?selected=" + id);
  await page.getByRole("button", { name: "Убрать из ротации" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Убрать", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await sql`select state from ad_campaigns where id=${id}`)[0].state,
    )
    .toBe("paused");
  expect(await (await page.request.get("/")).text()).not.toContain(
    `data-campaign="${id}"`,
  );
});
