// Run with the six supplied PNGs in order. Only the encoded site assets ship.
import sharp from "sharp";

const [staticHero, opening, beauty, fashion, culture, living] = process.argv.slice(2);
if (!living) throw new Error("Expected two hero and four editorial PNGs");
for (const file of process.argv.slice(2)) {
  const { width, height } = await sharp(file).metadata();
  if (width !== 1672 || height !== 941) throw new Error(`Check plant registration for ${file}`);
}

const output = "public/images/velvet";
async function encode(image, name, width) {
  await image.clone().resize({ width, withoutEnlargement: true })
    .webp({ quality: 94, effort: 6, smartSubsample: true })
    .toFile(`${output}/${name}.webp`);
}

await encode(sharp(staticHero), "hero", 1672);
for (const [name, file] of Object.entries({ beauty, fashion, culture, living })) {
  const image = sharp(file);
  await encode(image, name, 1672);
  // The index shows only the central 4:5 window. Keep the landscape for other layouts.
  const portrait = image.extract({ left: 460, top: 0, width: 752, height: 941 });
  for (const width of [192, 256, 384, 512, 752])
    await encode(portrait, `${name}-${width}`, width);
}

// Registration mask for the animated SVG. Cover the printed sprout on the
// blush backdrop in scene coordinates before generating any responsive crops.
const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941">
  <defs>
    <radialGradient id="blush" cx="48%" cy="13%" r="60%">
      <stop stop-color="#fee6e3"/><stop offset="1" stop-color="#fde0dc"/>
    </radialGradient>
  </defs>
  <path fill="url(#blush)" d="M824 842 L825 762 Q816 750 800 750
    C765 749 751 714 700 729 Q753 678 811 709 L832 736
    Q844 610 1022 624 C977 638 961 695 893 700
    Q846 704 843 800 L841 842 Z"/>
</svg>`);
const background = await sharp(opening).composite([{ input: mask }]).png().toBuffer();
await encode(sharp(background), "hero-no-plant", 1672);
for (const width of [960, 1280])
  await encode(sharp(background), `hero-no-plant-${width}`, width);
const mobile = sharp(background).extract({ left: 460, top: 0, width: 752, height: 941 });
for (const width of [512, 752])
  await encode(mobile, `hero-portrait-${width}`, width);
