// Local review fixtures only. Never accepts a production database.
import postgres from "postgres";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const url = process.env.DATABASE_URL;
if (
  !url ||
  !["localhost", "127.0.0.1"].includes(new URL(url).hostname) ||
  !new URL(url).pathname.endsWith("_test") ||
  process.env.NODE_ENV === "production"
)
  throw new Error(
    "Use a disposable localhost database ending in _test, outside production.",
  );
const directory =
  process.env.JOURNAL_LOCAL_MEDIA_DIR || "/tmp/journal-local-media";
await mkdir(directory, { recursive: true });
const sql = postgres(url, { max: 1 });
const ids = (i) => `81000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const palettes = [
  ["#EED5C6", "#9A5B72", "#3A2640"],
  ["#3A2640", "#9A5B72", "#FBF7F4"],
  ["#D3CBDC", "#6E5A68", "#2B1B2F"],
  ["#F5EAE4", "#9A5B72", "#2B1B2F"],
];
const names = [
  "Ритуал сияния",
  "Зимняя коллекция",
  "Формула ухода",
  "Форум красоты",
  "Ночная коллекция",
  "Осенний выпуск",
  "Архивная коллекция",
];
const now = Date.now(),
  day = 86400000;
try {
  const layouts = await sql`select published from site_page_layouts limit 1`;
  const sections = layouts[0]?.published?.sections || [];
  const homeSlots = sections
    .filter((s) => s.enabled)
    .map((s) => `home:${s.id}`);
  if (!homeSlots.length) homeSlots.push("home:editorial-feature");
  for (let i = 0; i < 7; i++) {
    const format = i === 3 ? "top" : i === 4 ? "inline" : "section";
    const [background, accent, ink] = palettes[i % 4];
    const assetIds = [];
    for (let mobile = 0; mobile < 2; mobile++) {
      const width =
        format === "top"
          ? mobile
            ? 320
            : 970
          : mobile || format === "inline"
            ? 300
            : 970;
      const height = format === "top" ? (mobile ? 100 : 90) : 250;
      const assetId = ids(100 + i * 2 + mobile),
        file = `${assetId}.png`;
      const titleSize = width > 500 ? 43 : 23;
      const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="b"><stop stop-color="${background}"/><stop offset="1" stop-color="${accent}"/></linearGradient><linearGradient id="glass"><stop stop-color="${background}"/><stop offset=".48" stop-color="${accent}"/><stop offset="1" stop-color="${background}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#b)"/><circle cx="${width * 0.83}" cy="${height * 0.65}" r="${height * 0.67}" fill="${background}" opacity=".3"/><g transform="translate(${width * 0.78},${height * 0.15}) rotate(12)"><rect x="0" y="0" width="${height * 0.22}" height="${height * 0.7}" rx="${height * 0.08}" fill="url(#glass)"/><rect x="${height * 0.025}" y="${-height * 0.07}" width="${height * 0.17}" height="${height * 0.13}" rx="4" fill="${ink}"/><path d="M${height * 0.04} ${height * 0.15}V${height * 0.5}" stroke="white" stroke-opacity=".6" stroke-width="3"/></g><text x="${width * 0.05}" y="${height * 0.28}" fill="${ink}" font-family="sans-serif" font-size="${width > 500 ? 12 : 9}" letter-spacing="2">BEAUTY · DEV / ТЕСТ</text><text x="${width * 0.05}" y="${height * 0.56}" fill="${ink}" font-family="Georgia,serif" font-size="${titleSize}">${names[i]}</text><text x="${width * 0.05}" y="${height * 0.79}" fill="${ink}" font-family="sans-serif" font-size="${width > 500 ? 15 : 11}">Демонстрационный рекламный материал</text></svg>`;
      const buffer = await sharp(Buffer.from(svg)).png().toBuffer();
      await sharp(buffer).toFile(`${directory}/${file}`);
      await sql`insert into ad_assets (id,url,mime,width,height,bytes,kind) values (${assetId},${`/api/local-media/${file}`},'image/png',${width},${height},${buffer.length},'static') on conflict (id) do update set url=excluded.url, bytes=excluded.bytes`;
      assetIds.push(assetId);
    }
    const startsAt = new Date(
      now + (i === 1 ? 2 : i === 2 ? 3 : -6) * day,
    ).toISOString();
    const data = {
      name: names[i],
      advertiser: [
        "Maison Lumière · тест",
        "Studio Éclat · тест",
        "Laboratoire 08 · тест",
        "Beauty Forum · тест",
      ][i % 4],
      format,
      paid: true,
      destination: "https://example.com",
      alt: `Тестовый рекламный макет «${names[i]}»`,
      cta: "Подробнее",
      desktopAssetId: assetIds[0],
      mobileAssetId: assetIds[1],
      posterAssetId: null,
      captionAssetId: null,
      meaningfulAudio: false,
      transcript: "",
      startsAt,
      endsAt:
        i === 2 ? null : new Date(now + (i === 5 ? -1 : 8) * day).toISOString(),
      countdown: format === "top",
      priority: [72, 60, 50, 90, 40, 30, 20][i],
      pages: [i === 4 ? "article" : "home"],
      categories: [],
      articleIds: [],
      slots: [
        format === "top"
          ? "top"
          : format === "inline"
            ? "article:1"
            : homeSlots[i % homeSlots.length],
      ],
      creativeReviewed: true,
    };
    const state = [
      "active",
      "active",
      "draft",
      "active",
      "paused",
      "active",
      "archived",
    ][i];
    await sql`insert into ad_campaigns (id,state,data,draft,version,updated_at) values (${ids(i + 1)},${state},${sql.json(data)},${sql.json(data)},1,${new Date(now - i * 1000)}) on conflict (id) do update set state=excluded.state,data=excluded.data,draft=excluded.draft,version=ad_campaigns.version+1,updated_at=excluded.updated_at`;
  }
  // Fixed UUIDs make repeat runs safe; counts are explicitly synthetic dev events.
  for (let i = 0; i < 70; i++) {
    await sql`insert into ad_events (id,page_view,campaign_id,creative_id,slot,event,created_at) values (${ids(1000 + i)},${ids(2000 + i)},${ids(1)},${ids(100)},${homeSlots[0]},${i % 5 === 0 ? "click" : i % 3 === 0 ? "viewable" : "delivered"},${new Date(now - (i % 14) * day)}) on conflict (id) do nothing`;
  }
  console.log(
    `Seeded 7 labeled development campaigns, 14 artwork assets and 70 test events in ${new URL(url).pathname}. Media: ${directory}`,
  );
} finally {
  await sql.end();
}
