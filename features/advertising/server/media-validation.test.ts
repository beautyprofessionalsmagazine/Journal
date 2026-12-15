import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { sampleAssetEdges } from "./asset-edges";
import { inspectAdMedia } from "./media-validation";
test("corrupt MP4 reports a creative decode failure, not a storage failure", async () => {
  const bytes = Buffer.concat([
    Buffer.from([0, 0, 0, 24]),
    Buffer.from("ftypisom000000000000corrupt"),
  ]);
  await assert.rejects(() => inspectAdMedia(bytes), /Cannot decode this MP4/);
});
test("media decoding rejects corrupt bytes, unsafe formats and excessive uploads", async () => {
  for (const bytes of [
    Buffer.from('<svg onload="x"/>'),
    Buffer.from("GIF89a corrupt"),
    Buffer.alloc(4 * 1024 * 1024 + 1),
  ])
    await assert.rejects(() => inspectAdMedia(bytes));
});
test("image metadata is decoded from bytes, independent of browser MIME", async () => {
  const bytes = await sharp({
    create: { width: 320, height: 100, channels: 3, background: "#eed5c6" },
  })
    .png()
    .toBuffer();
  const result = await inspectAdMedia(bytes);
  assert.equal(result.mime, "image/png");
  assert.equal(result.width, 320);
  assert.equal(result.kind, "static");
});
test("captions require timed WebVTT cues", async () => {
  await assert.rejects(() => inspectAdMedia(Buffer.from("WEBVTT\nplain text")));
  const result = await inspectAdMedia(
    Buffer.from("WEBVTT\n\n00:00.000 --> 00:02.000\nAn introduction.\n"),
  );
  assert.equal(result.kind, "captions");
});

test("AVIF container is decoded as an image, not mistaken for MP4", async () => {
  const bytes = await sharp({
    create: { width: 300, height: 250, channels: 3, background: "#eed5c6" },
  })
    .avif()
    .toBuffer();
  const result = await inspectAdMedia(bytes);
  assert.equal(result.mime, "image/avif");
  assert.equal(result.width, 300);
});

test('real Velvet review creatives decode in every supported media type and placement geometry', async () => {
  const {readFile} = await import('node:fs/promises');
  for (const [file,width,height,kind] of [
    ['top.gif',970,90,'animated'],['top-mobile.gif',320,100,'animated'],
    ['section.gif',970,250,'animated'],['rectangle.gif',300,250,'animated'],
    ['rectangle.png',300,250,'static'],['rectangle.jpeg',300,250,'static'],
    ['rectangle.webp',300,250,'static'],['rectangle.avif',300,250,'static'],
    ['video.mp4',640,360,'video'],['captions.vtt',0,0,'captions'],
  ] as const) {
    const result=await inspectAdMedia(await readFile(`tests/fixtures/advertising/velvet-${file}`));
    assert.equal(result.width,width,file); assert.equal(result.height,height,file); assert.equal(result.kind,kind,file);
    if(kind==='animated')assert.ok(result.fallback?.length,file);
  }
});

test("samples both opaque edges independently, ignoring the interior", async () => {
  const pixels = Buffer.alloc(320 * 50 * 4, 255);
  for (let y = 0; y < 50; y++) {
    const start = y * 320 * 4;
    pixels.writeUInt32BE(0xfff1dcff, start);
    pixels.writeUInt32BE(0xfdf3dcff, start + 4);
    pixels.writeUInt32BE(0x1a9cc0ff, start + 318 * 4);
    pixels.writeUInt32BE(0x1a9cc0ff, start + 319 * 4);
  }
  async function inspect() {
    return inspectAdMedia(await sharp(pixels, {
      raw: { width: 320, height: 50, channels: 4 },
    }).png().toBuffer());
  }
  const clean = await inspect();
  assert.equal(clean.edgeLeft, "#fef2dc");
  assert.equal(clean.edgeRight, "#1a9cc0");
  pixels[3] = 254;
  const translucent = await inspect();
  assert.equal(translucent.edgeLeft, null);
  assert.equal(translucent.edgeRight, "#1a9cc0");
  pixels[318 * 4] = 255;
  assert.equal((await inspect()).edgeRight, "#1a9cc0");
  const textured = await sharp(pixels, {
    raw: { width: 320, height: 50, channels: 4 },
  }).png().toBuffer();
  assert.equal((await sampleAssetEdges(textured)).edgeRight, null);
  // The optional library backfill accepts an opaque edge with a highlight,
  // but never invents a background for a translucent pixel.
  assert.deepEqual(await sampleAssetEdges(textured, { includeTextured: true }), {
    edgeLeft: null,
    edgeRight: "#1a9cc0",
  });
});

test("an animated asset samples only its first frame", async () => {
  const bytes = await sharp({
    create: { width: 320, height: 100, channels: 3, background: "#111111" },
  }).composite([{
    input: { create: { width: 320, height: 50, channels: 3, background: "#eeeeee" } },
    left: 0, top: 50,
  }]).removeAlpha().raw().toBuffer();
  const gif = await sharp(bytes, {
    raw: { width: 320, height: 100, channels: 3, pageHeight: 50 },
  }).gif().toBuffer();
  const result = await inspectAdMedia(gif);
  assert.equal(result.kind, "animated");
  assert.equal(result.edgeLeft, "#111111");
  assert.equal(result.edgeRight, "#111111");
});
