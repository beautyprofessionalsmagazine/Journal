import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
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
