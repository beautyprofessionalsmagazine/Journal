// Generates the site's SEO image assets from the artwork already in the repo:
//
//   public/images/og-default.png   1200 x 630 default social share image
//   app/icon.png                   192 x 192 favicon (Google asks for > 48 px)
//   app/apple-icon.png             180 x 180 Apple touch icon
//   app/favicon.ico                16 / 32 / 48 px, for crawlers that request it
//   public/images/journal-bg.webp  the paper texture, 937 KB PNG -> a few dozen KB
//
// The approved compact Velvet symbol owns browser and iOS icons.
// The transparent wordmark owns the social image; neither contains historical header text.
// Usage: node scripts/generate-seo-assets.mjs

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const at = (path) => resolve(root, path);

const LOGO = at("public/images/velvet/wordmark.webp");
const BACKGROUND = "#F5EDEF";
const SYMBOL = at("public/images/velvet/logo.svg");

function brandSurface(width, height) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${BACKGROUND}"/></svg>`);
}

async function squareIcon(letter, size) {
  const inner = Math.round(size * 0.58);
  const mark = await sharp(letter)
    .resize({ width: inner, height: inner, fit: "inside" })
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toBuffer();
}

async function appleTouchIcon() {
  const symbol = (await readFile(SYMBOL, "utf8"))
    .replaceAll("#801D3D", "#FFF5ED")
    .replaceAll("#626B4D", "#BDC782");
  const mark = await sharp(Buffer.from(symbol), { density: 288 })
    .resize({ width: 624 })
    .png()
    .toBuffer();
  const tile = await sharp({
    create: { width: 720, height: 720, channels: 3, background: "#701C41" },
  }).composite([{ input: mark, gravity: "center" }]).png().toBuffer();
  return sharp(tile).resize(180).removeAlpha().png().toBuffer();
}

/** An .ico container holding PNG images (supported by every current browser). */
function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...images.map(({ data }) => data)]);
}

async function main() {
  const letter = await sharp(SYMBOL).trim().png().toBuffer();

  await writeFile(at("app/icon.png"), await squareIcon(letter, 192));
  await writeFile(at("app/apple-icon.png"), await appleTouchIcon());
  await writeFile(
    at("app/favicon.ico"),
    buildIco(
      await Promise.all(
        [16, 32, 48].map(async (size) => ({
          size,
          data: await squareIcon(letter, size),
        })),
      ),
    ),
  );

  const logo = await sharp(await readFile(LOGO))
    .resize({ width: 760 })
    .toBuffer();
  await writeFile(
    at("public/images/og-default.png"),
    await sharp(brandSurface(1200, 630))
      .composite([{ input: logo, gravity: "center" }])
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

  await writeFile(
    at("public/images/journal-bg.webp"),
    await sharp(at("public/images/journal-bg.PNG"))
      .webp({ quality: 82, effort: 6 })
      .toBuffer(),
  );

  console.log("SEO assets written.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
