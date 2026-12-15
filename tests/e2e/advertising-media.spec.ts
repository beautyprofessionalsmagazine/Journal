import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import postgres from "postgres";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";
import type {
  Asset,
  CampaignInput,
} from "../../features/advertising/lib/model";
const url = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !url ||
  !["127.0.0.1", "localhost"].includes(new URL(url).hostname) ||
  !new URL(url).pathname.endsWith("_test")
)
  throw Error("Explicit disposable local database required.");
const sql = postgres(url, { max: 1 });
const base = process.env.JOURNAL_TEST_URL || "http://localhost:3118";
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("Пароль", { exact: true })
    .fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: /Войти/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function upload(api: APIRequestContext, file: string, mimeType: string) {
  const r = await api.post("/api/advertising/upload", {
    headers: { origin: base },
    multipart: {
      file: {
        name: file.split("/").at(-1)!,
        mimeType,
        buffer: await readFile(file),
      },
    },
  });
  expect(r.status(), await r.text()).toBe(200);
  return (await r.json()).asset as Asset;
}
const created: string[] = [];
async function seed(art: Asset, patch: Partial<CampaignInput> = {}) {
  const data: CampaignInput = {
    name: "Local media verification",
    advertiser: "Local fixture",
    format: "inline",
    paid: true,
    destination: "https://example.test",
    alt: "Local test artwork",
    cta: "Visit advertiser",
    rotationSeconds: 25,
    rotationOrder: 0,
    wideAssetId: null,
    desktopAssetId: art.id,
    mobileAssetId: null,
    posterAssetId: null,
    captionAssetId: null,
    meaningfulAudio: false,
    transcript: "",
    startsAt: new Date(Date.now() - 60000).toISOString(),
    endsAt: null,
    countdown: false,
    priority: 99,
    pages: ["home", "article", "other"],
    categories: [],
    articleIds: [],
    slots: ["article:1"],
    creativeReviewed: true,
    ...patch,
  };
  const [c] =
    await sql`insert into ad_campaigns (state,data,draft) values ('active',${sql.json(data)},${sql.json(data)}) returning id`;
  created.push(c.id);
  return c.id as string;
}
let previous: string[] = [];
let fixtures: string;
test.beforeAll(async () => {
  fixtures = await mkdtemp(join(tmpdir(), "journal-ad-media-"));
  if (!ffmpeg) throw Error("FFmpeg missing");
  execFileSync(
    ffmpeg,
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=320x180:rate=10",
      "-t",
      "2",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      join(fixtures, "video-fixture.mp4"),
    ],
    { stdio: "ignore" },
  );
  execFileSync(
    ffmpeg,
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=970x250:rate=5",
      "-t",
      "2",
      join(fixtures, "motion-fixture.gif"),
    ],
    { stdio: "ignore" },
  );
  await sharp({
    create: { width: 320, height: 180, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile(join(fixtures, "poster.png"));
  await sharp({
    create: { width: 970, height: 90, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile(join(fixtures, "top.png"));
  await sharp({
    create: { width: 320, height: 100, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile(join(fixtures, "top-mobile.png"));
  previous = (
    await sql`update ad_campaigns set state='paused' where state='active' returning id`
  ).map((c) => c.id);
});
test.afterEach(async () => {
  if (!created.length) return;
  await sql`delete from ad_events where campaign_id in ${sql(created)}`;
  await sql`delete from ad_audit where campaign_id in ${sql(created)}`;
  await sql`delete from ad_campaigns where id in ${sql(created)}`;
  created.length = 0;
});
test.afterAll(async () => {
  if (previous.length)
    await sql`update ad_campaigns set state='active' where id in ${sql(previous)}`;
  await sql.end();
  if (fixtures) await rm(fixtures, { recursive: true, force: true });
});
test("decoded GIF, reduced motion, recovery and exclusion of legacy video", async ({
  page,
}) => {
  await login(page);
  const corrupt = await page.request.post("/api/advertising/upload", {
    headers: { origin: base },
    multipart: {
      file: {
        name: "looks-valid.png",
        mimeType: "image/png",
        buffer: Buffer.from("GIF89a corrupt"),
      },
    },
  });
  expect(corrupt.status()).toBe(400);
  const gif = await upload(
    page.request,
    join(fixtures, "motion-fixture.gif"),
    "image/gif",
  );
  expect(gif.kind).toBe("animated");
  expect(gif.fallbackUrl).toBeTruthy();
  const poster = await upload(
    page.request,
    join(fixtures, "poster.png"),
    "image/png",
  );
  const movie = await upload(
    page.request,
    join(fixtures, "video-fixture.mp4"),
    "video/mp4",
  );
  expect(movie.kind).toBe("video");
  const captions = await page.request.post("/api/advertising/upload", {
    headers: { origin: base },
    multipart: {
      file: {
        name: "captions.vtt",
        mimeType: "text/vtt",
        buffer: Buffer.from(
          "WEBVTT\n\n00:00.000 --> 00:02.000\nLocal test pattern.\n",
        ),
      },
    },
  });
  expect(captions.status()).toBe(200);
  const caption = (await captions.json()).asset;
  const [article] =
    await sql`select slug from articles where status='published' order by length(content_json::text) desc limit 1`;
  const narrow = await upload(
    page.request,
    join(fixtures, "top.png"),
    "image/png",
  );
  const phone = await upload(
    page.request,
    join(fixtures, "top-mobile.png"),
    "image/png",
  );
  const gifId = await seed(narrow, {
    wideAssetId: gif.id,
    mobileAssetId: phone.id,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/articles/${article.slug}`);
  const gifUnit = page.locator(`.ad-section[data-campaign="${gifId}"]`);
  await expect(gifUnit).toBeVisible();
  await gifUnit.scrollIntoViewIfNeeded();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.fallbackUrl!);
  await gifUnit.getByRole("button", { name: "Play animation" }).click();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.url);
  await gifUnit.getByRole("button", { name: "Pause animation" }).click();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.fallbackUrl!);
  const height = await gifUnit
    .locator(".ad-frame")
    .evaluate((e) => e.clientHeight);
  await page.route("**/api/local-media/*", (route) => route.abort());
  await page.reload();
  await expect(gifUnit).toContainText("Creative unavailable");
  expect(
    await gifUnit.locator(".ad-frame").evaluate((e) => e.clientHeight),
  ).toBe(height);
  await sql`update ad_campaigns set state='paused' where id=${gifId}`;
  const videoId = await seed(movie, {
    format: "video",
    posterAssetId: poster.id,
    captionAssetId: caption.id,
    meaningfulAudio: true,
    transcript: "Local test pattern.",
  });
  await page.reload();
  await expect(page.locator(`[data-campaign="${videoId}"]`)).toHaveCount(0);
  await expect(page.locator(".ad-unit video")).toHaveCount(0);
  await sql`update ad_campaigns set state='paused' where id=${videoId}`;
});
test("top band follows responsive files, disclosures, and missing media", async ({ page }) => {
  await login(page);
  const desktop = join(fixtures, "split.png");
  const phone = join(fixtures, "short.png");
  await sharp({
    create: { width: 728, height: 90, channels: 3, background: "#fff1dc" },
  }).composite([{
    input: { create: { width: 364, height: 90, channels: 3, background: "#1a9cc0" } },
    left: 364, top: 0,
  }, {
    // A bright reflection on the right edge of an otherwise blue background.
    input: { create: { width: 16, height: 20, channels: 3, background: "#ffffff" } },
    left: 712, top: 30,
  }]).png().toFile(desktop);
  await sharp({
    create: { width: 320, height: 50, channels: 3, background: "#3b0b17" },
  }).png().toFile(phone);
  const top = await upload(page.request, desktop, "image/png");
  const mobile = await upload(page.request, phone, "image/png");
  const wide = await upload(page.request, "tests/fixtures/advertising/velvet-section.png", "image/png");
  expect([top.edgeLeft, top.edgeRight]).toEqual(["#fff1dc", "#1a9cc0"]);
  await seed(top, {
    wideAssetId: wide.id, mobileAssetId: mobile.id, paid: false, format: "top",
  });
  await page.goto("/about");
  const band = page.locator(".site-page > .ad-top");
  await expect(band).toHaveAccessibleName("Promotion");
  await expect(band.locator(".ad-disclosure")).toContainText("Local fixture");
  await expect(band.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer");
  const frame = band.locator(".ad-frame");
  for (const width of [1440, 1400, 1399, 1024, 768, 640, 639, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const small = width < 640;
    const fileWidth = small ? 320 : Math.min(width, 728);
    await expect(band).toHaveCSS("--ad-left", small ? "rgb(59, 11, 23)" : "rgb(255, 241, 220)");
    await expect(band).toHaveCSS("--ad-right", small ? "rgb(59, 11, 23)" : "rgb(26, 156, 192)");
    await expect(band.locator(".ad-separator")).toBeVisible({ visible: width < 1400 });
    const box = (await frame.boundingBox())!;
    expect(box.width).toBe(fileWidth);
    expect(box.height).toBeCloseTo(small ? 50 : fileWidth * 90 / 728, 1);
    expect(box.x).toBeCloseTo((width - fileWidth) / 2);
    const edge = await frame.locator("picture").evaluate((picture) => {
      const style = getComputedStyle(picture, "::after");
      return { width: parseFloat(style.width), image: style.backgroundImage };
    });
    expect(edge.width).toBe(Math.min(small ? 24 : 40, box.x));
    expect(edge.image).toContain(small ? mobile.url : top.url);
    if (width === 1440) {
      const { data, info } = await sharp(await band.screenshot()).raw().toBuffer({ resolveWithObject: true });
      const red = (x: number) => data[(40 * info.width + x) * info.channels];
      const end = box.x + fileWidth;
      expect(red(end - 1)).toBe(255);
      expect(red(end)).toBeGreaterThan(240);
      expect(red(end + 20)).toBeGreaterThan(100);
      expect(red(end + 20)).toBeLessThan(175);
      expect(red(end + 40)).toBe(26);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.route("**" + mobile.url, (route) =>
    route.fulfill({ contentType: "image/png", body: "corrupt" }));
  await page.reload();
  await expect(band.getByRole("link")).toContainText("Creative unavailable");
  await expect(band).toHaveCSS("--ad-left", "rgb(56, 13, 27)");
  await expect(band).toHaveCSS("padding-top", "8px");
  await expect(frame).toHaveCSS("height", "50px");
  await expect(frame).toHaveCSS("outline-width", "1px");
});

test("top ad scrolls away, page scope refreshes, duplicate events dedupe and old expiry does not interrupt rotation", async ({
  page,
}) => {
  await login(page);
  const main = await upload(
      page.request,
      join(fixtures, "top.png"),
      "image/png",
    ),
    mobile = await upload(
      page.request,
      join(fixtures, "top-mobile.png"),
      "image/png",
    );
  const wide = await upload(
    page.request,
    "tests/fixtures/advertising/velvet-section.png",
    "image/png",
  );
  const id = await seed(main, {
    wideAssetId: wide.id,
    format: "top",
    mobileAssetId: mobile.id,
    slots: ["top"],
    countdown: true,
    endsAt: new Date(Date.now() + 45000).toISOString(),
  });
  const events: Record<string, string>[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/advertising/events")) {
      try {
        events.push(r.postDataJSON());
      } catch {}
    }
  });
  await page.goto("/");
  const ad = page.locator(`.ad-top[data-campaign="${id}"]`);
  await expect(ad).toBeVisible();
  await expect
    .poll(() => events.some((e) => e.event === "viewable"))
    .toBe(true);
  const event = events.find((e) => e.event === "viewable")!;
  await page.request.post("/api/advertising/events", {
    headers: { origin: base },
    data: event,
  });
  expect(
    (
      await sql`select count(*)::int n from ad_events where page_view=${event.pageView} and event='viewable'`
    )[0].n,
  ).toBe(1);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(350);
  expect(
    await ad.evaluate((e) => e.getBoundingClientRect().bottom),
  ).toBeLessThan(0);
  expect(
    await page
      .locator(".journal-masthead")
      .evaluate((e) => e.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.goto("/advertise");
  await expect(page).toHaveURL(/\/advertise$/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1600);
  const pageIds = new Set(
    events.filter((e) => e.event === "delivered").map((e) => e.pageView),
  );
  expect(pageIds.size).toBeGreaterThan(1);
  await page.clock.install();
  const frame = ad.locator(".ad-frame");
  const height = await frame.evaluate((e) => e.getBoundingClientRect().height);
  await page.clock.fastForward(60000);
  await expect(page.locator(`[data-campaign="${id}"]`)).not.toContainText(
    "This promotion has ended",
  );
  expect(await frame.evaluate((e) => e.getBoundingClientRect().height)).toBe(
    height,
  );
  await sql`update ad_campaigns set state='paused' where id=${id}`;
  await page.reload();
  await expect(page.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
});

test("article slots follow the server clock, wrap and attribute reused artwork to the current advertiser", async ({
  page,
}) => {
  await login(page);
  const top = await upload(
    page.request,
    join(fixtures, "top.png"),
    "image/png",
  );
  const phone = await upload(
    page.request,
    join(fixtures, "top-mobile.png"),
    "image/png",
  );
  const wide = await upload(
    page.request,
    "tests/fixtures/advertising/velvet-section.png",
    "image/png",
  );
  const files = { wideAssetId: wide.id, mobileAssetId: phone.id };
  const first = await seed(top, files);
  const second = await seed(top, {
    ...files,
    rotationOrder: 1,
    rotationSeconds: 15,
    advertiser: "Second advertiser",
  });
  const [article] =
    await sql`select slug from articles where status='published' order by length(content_json::text) desc limit 1`;
  const now = Date.now();
  const time = now - (now % 40000) + 22000;
  await page.clock.install({ time: new Date(time - 5000) });
  await page.clock.pauseAt(new Date(time));
  let serverTime = time;
  await page.route("**/api/advertising/rotation", async route => {
    const response = await route.fetch();
    await route.fulfill({response,json:{...await response.json(),serverTime}});
  });
  const synced = page.waitForResponse("**/api/advertising/rotation");
  await page.goto("/articles/" + article.slug);
  const units = page.locator(".ad-unit");
  const showing = (id: string) =>
    expect(page.locator(`.ad-unit[data-campaign="${id}"]`)).toHaveCount(2);
  await synced;
  await page.clock.runFor(1000);
  await showing(first);
  await expect(units.getByRole("button")).toHaveCount(0);
  await expect(units.locator(".ad-disclosure")).toContainText("Local fixture");
  await page.clock.runFor(3200);
  await showing(second);
  await units.first().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      units
        .first()
        .locator(".ad-frame img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(
      async () =>
        (
          await sql`select count(*)::int n from ad_events where campaign_id=${second} and event='delivered'`
        )[0].n,
    )
    .toBeGreaterThan(0);
  await page.clock.runFor(1500);
  await units
    .first()
    .locator("a")
    .evaluate((a) => {
      a.addEventListener("click", (e) => e.preventDefault(), { once: true });
      a.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true }),
      );
    });
  await expect
    .poll(async () =>
      (
        await sql`select distinct event from ad_events where campaign_id=${second}`
      ).map((row) => row.event),
    )
    .toEqual(expect.arrayContaining(["click", "viewable"]));
  serverTime = time + 19000;
  await page.clock.runFor(15000);
  await showing(first);
  await expect(units.getByRole("button")).toHaveCount(0);
});

test("overview changes per-campaign seconds, swaps neighbours and appends returning campaigns", async ({
  page,
}) => {
  await login(page);
  const top = await upload(
    page.request,
    join(fixtures, "top.png"),
    "image/png",
  );
  const phone = await upload(
    page.request,
    join(fixtures, "top-mobile.png"),
    "image/png",
  );
  const wide = await upload(
    page.request,
    "tests/fixtures/advertising/velvet-section.png",
    "image/png",
  );
  const files = { wideAssetId: wide.id, mobileAssetId: phone.id };
  const first = await seed(top, files);
  const second = await seed(top, {
    ...files,
    name: "Second campaign",
    rotationOrder: 1,
    rotationSeconds: 20,
  });
  await page.goto("/admin/advertising?selected=" + second);
  const strip = page.locator(".rotbar"),
    info = page.locator(".ov-info"),
    input = info.locator(".dur input");
  await expect(strip).toContainText("Круг 45 сек");
  await strip.getByRole("button", { name: "Пауза", exact: true }).click();
  await page
    .getByRole("button", { name: "Ротация на сайте", exact: true })
    .click();
  await expect(page.locator(".b-pause")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await info.getByRole("button", { name: "30 сек", exact: true }).click();
  await expect(strip).toContainText("Круг 55 сек");
  for (const [value, total] of [
    [45, 70],
    [5, 35],
    [90, 85],
    [20, 45],
  ]) {
    await input.fill(String(value));
    await input.press("Enter");
    await expect(strip).toContainText("Круг " + total + " сек");
  }
  await info.getByRole("button", { name: "Раньше в круге" }).click();
  await expect(info.locator(".pos b")).toHaveText("1");
  const remove = info.getByRole("button", { name: "Убрать из ротации" });
  await remove.click();
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await remove.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Убрать", exact: true })
    .click();
  await expect(strip).toContainText("Круг 25 сек");
  await info.getByRole("button", { name: "Добавить в ротацию" }).click();
  await expect(info.locator(".pos b")).toHaveText("2");
  await expect(strip).toContainText("Круг 45 сек");
  const changes =
    await sql`select campaign_id from ad_audit where action='move' and campaign_id in ${sql([first, second])}`;
  expect(changes.map((c) => c.campaign_id).sort()).toEqual(
    [first, second].sort(),
  );
});
