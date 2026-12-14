import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import postgres from "postgres";
import { readFile } from "node:fs/promises";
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
    .getByLabel("Password", { exact: true })
    .fill("journal-local-review");
  await page.getByRole("button", { name: /sign in/i }).click();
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
async function seed(art: Asset, patch: Partial<CampaignInput> = {}) {
  const data: CampaignInput = {
    name: "Local media verification",
    advertiser: "Local fixture",
    format: "inline",
    paid: true,
    destination: "https://example.test",
    alt: "Local test artwork",
    cta: "Visit advertiser",
    rotationSeconds:25,rotationOrder:0,wideAssetId:null,desktopAssetId: art.id,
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
  return c.id as string;
}
test.beforeAll(async () => {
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
      "/tmp/journal-video-fixture.mp4",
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
      "testsrc=size=300x250:rate=5",
      "-t",
      "2",
      "/tmp/journal-motion-fixture.gif",
    ],
    { stdio: "ignore" },
  );
  await sharp({
    create: { width: 320, height: 180, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile("/tmp/journal-poster.png");
  await sharp({
    create: { width: 970, height: 90, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile("/tmp/journal-top.png");
  await sharp({
    create: { width: 320, height: 100, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toFile("/tmp/journal-top-mobile.png");
  await sql`update ad_campaigns set state='paused'`;
});
test.afterAll(async () => {
  await sql`update ad_campaigns set state='paused' where data->>'name'='Local media verification'`;
  await sql.end();
});
test("decoded GIF, reduced motion, captions, deliberate video, background pause and failure recovery", async ({
  page,
  context,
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
    "/tmp/journal-motion-fixture.gif",
    "image/gif",
  );
  expect(gif.kind).toBe("animated");
  expect(gif.fallbackUrl).toBeTruthy();
  const poster = await upload(
    page.request,
    "/tmp/journal-poster.png",
    "image/png",
  );
  const movie = await upload(
    page.request,
    "/tmp/journal-video-fixture.mp4",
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
  const gifId = await seed(gif);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/articles/${article.slug}`);
  const gifUnit = page.locator(`[data-campaign="${gifId}"]`);
  await expect(gifUnit).toBeVisible();
  await gifUnit.scrollIntoViewIfNeeded();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.fallbackUrl!);
  await gifUnit.getByRole("button", { name: "Play animation" }).click();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.url);
  await gifUnit.getByRole("button", { name: "Pause animation" }).click();
  await expect(gifUnit.locator("img")).toHaveAttribute("src", gif.fallbackUrl!);
  await sql`update ad_campaigns set state='paused' where id=${gifId}`;
  const videoId = await seed(movie, {
    format: "video",
    posterAssetId: poster.id,
    captionAssetId: caption.id,
    meaningfulAudio: true,
    transcript: "Local test pattern.",
  });
  const mediaRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".mp4")) mediaRequests.push(r.url());
  });
  await page.reload();
  const unit = page.locator(`[data-campaign="${videoId}"]`);
  await expect(unit).toBeVisible();
  expect(mediaRequests).toEqual([]);
  await unit.scrollIntoViewIfNeeded();
  await unit
    .getByRole("button", { name: "Play video from Local fixture" })
    .click();
  await expect(unit.locator("video")).toBeVisible();
  await expect
    .poll(() =>
      unit.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(0);
  await expect(unit.locator("track")).toHaveAttribute("src", caption.url);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect
    .poll(() =>
      unit.locator("video").evaluate((v: HTMLVideoElement) => v.paused),
    )
    .toBe(true);
  await unit.scrollIntoViewIfNeeded();
  await unit.locator("video").evaluate((v: HTMLVideoElement) => v.play());
  const other = await context.newPage();
  await other.goto("/advertise");
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(() =>
      unit.locator("video").evaluate((v: HTMLVideoElement) => v.paused),
    )
    .toBe(true);
  await other.close();
  await page.reload();
  await page.route("**/api/local-media/*.mp4", (r) => r.abort());
  await page.locator(`[data-campaign="${videoId}"]`).scrollIntoViewIfNeeded();
  const before = await page
    .locator(`[data-campaign="${videoId}"] .ad-frame`)
    .evaluate((e) => e.getBoundingClientRect().height);
  await page
    .getByRole("button", { name: "Play video from Local fixture" })
    .click();
  await expect(page.locator(`[data-campaign="${videoId}"]`)).toContainText(
    "Creative unavailable",
  );
  expect(
    await page
      .locator(`[data-campaign="${videoId}"] .ad-frame`)
      .evaluate((e) => e.getBoundingClientRect().height),
  ).toBe(before);
  await sql`update ad_campaigns set state='paused' where id=${videoId}`;
});
test("top ad scrolls away, page scope refreshes, duplicate events dedupe and expiry retains geometry", async ({
  page,
}) => {
  await login(page);
  const main = await upload(page.request, "/tmp/journal-top.png", "image/png"),
    mobile = await upload(
      page.request,
      "/tmp/journal-top-mobile.png",
      "image/png",
    );
  const id = await seed(main, {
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
  const ad = page.locator(`[data-campaign="${id}"]`);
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
      .locator(".adaptive-header")
      .evaluate((e) => e.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "Advertise", exact: true }).click();
  await expect(page).toHaveURL(/\/advertise$/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1600);
  const pageIds = new Set(
    events.filter((e) => e.event === "delivered").map((e) => e.pageView),
  );
  expect(pageIds.size).toBeGreaterThan(1);
  await page.clock.install();
  const frame = page.locator(`[data-campaign="${id}"] .ad-frame`);
  const height = await frame.evaluate((e) => e.getBoundingClientRect().height);
  await page.clock.fastForward(60000);
  await expect(page.locator(`[data-campaign="${id}"]`)).toContainText(
    "This promotion has ended",
  );
  expect(await frame.evaluate((e) => e.getBoundingClientRect().height)).toBe(
    height,
  );
  await sql`update ad_campaigns set state='paused' where id=${id}`;
  await page.reload();
  await expect(page.locator(`[data-campaign="${id}"]`)).toHaveCount(0);
});
