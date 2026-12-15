import { test } from "node:test";
import assert from "node:assert/strict";
import {
  planAds,
  turnAt,
  campaignReadiness,
  campaignSchema,
  type Campaign,
  type Asset,
} from "./model";
import { articleAdBoundaries } from "./article-slots";
const now = new Date("2026-12-01T12:00:00Z");
const asset: Asset = {
  id: "00000000-0000-4000-8000-000000000001",
  url: "https://assets.example.test/a.png",
  fallbackUrl: null,
  mime: "image/png",
  width: 970,
  height: 250,
  bytes: 1000,
  duration: null,
  kind: "static",
};
const mobile: Asset = {
  ...asset,
  id: "00000000-0000-4000-8000-000000000002",
  width: 320,
  height: 100,
};
const narrow = {
  ...asset,
  height: 90,
  id: "00000000-0000-4000-8000-000000000003",
};
const assets = [narrow, asset, mobile];
function campaign(id: string, patch: Partial<Campaign["data"]> = {}): Campaign {
  return {
    id,
    version: 1,
    state: "active",
    updatedAt: now,
    data: {
      name: "Fixture campaign",
      advertiser: "Fixture advertiser",
      format: "section",
      paid: true,
      destination: "https://example.test",
      alt: "Creative description",
      cta: "Details",
      desktopAssetId: narrow.id,
      wideAssetId: asset.id,
      rotationSeconds: 25,
      rotationOrder: 1,
      mobileAssetId: mobile.id,
      posterAssetId: null,
      captionAssetId: null,
      meaningfulAudio: false,
      transcript: "",
      startsAt: "2026-12-01T12:00:00.000Z",
      endsAt: "2026-12-02T12:00:00.000Z",
      countdown: false,
      priority: 0,
      pages: ["home", "article"],
      categories: [],
      articleIds: [],
      slots: ["home:latest"],
      creativeReviewed: true,
      ...patch,
    },
  };
}
test("rotation follows per-campaign durations on UTC boundaries and wraps", () => {
  const durations = [25, 20, 30];
  for (const [ms, index] of [
    [0, 0],
    [24999, 0],
    [25000, 1],
    [44999, 1],
    [45000, 2],
    [75000, 0],
    [175000, 1],
  ])
    assert.equal(turnAt(durations, ms).index, index);
  assert.equal(turnAt(durations, 24000).remaining, 1000);
});
test("all page types share the ordered published loop, never draft data, dates or targeting", () => {
  const first = campaign("b", {
    priority: 0,
    rotationOrder: 1,
    articleIds: [mobile.id],
    pages: [],
    endsAt: "2026-01-01T00:00:00Z",
  });
  const second = campaign("a", {
    priority: 99,
    rotationOrder: 2,
    rotationSeconds: 10,
  });
  first.draft = { ...first.data, advertiser: "secret" };
  for (const page of ["article", "home", "other", "category"] as const) {
    const plan = planAds(
      [second, first],
      assets,
      { page, slots: ["top", "top", "home:a", "home:b"] },
      now,
    );
    assert.equal(plan.length, 3);
    for (const ad of plan) {
      assert.deepEqual(
        ad.turns.map((t) => t.campaign.id),
        ["b", "a"],
      );
      assert.equal(
        ad.turns[0].desktop.id,
        ad.slot === "top" ? narrow.id : asset.id,
      );
      assert.equal(ad.turns[0].mobile.id, mobile.id);
      assert.ok(!JSON.stringify(ad).includes("secret"));
    }
  }
});
test("old strict JSON defaults safely and invalid rotations cannot enter delivery", () => {
  const c = campaign("c"),
    legacy: Record<string, unknown> = { ...c.data };
  for (const k of ["wideAssetId", "rotationSeconds", "rotationOrder"])
    delete legacy[k];
  const parsed = campaignSchema.parse(legacy);
  assert.equal(parsed.rotationSeconds, 25);
  assert.equal(parsed.wideAssetId, null);
  assert.ok(campaignReadiness(parsed, assets).length);
  for (const seconds of [9, 10.5, 61])
    assert.ok(
      !campaignSchema.safeParse({ ...c.data, rotationSeconds: seconds })
        .success,
    );
  for (const state of ["draft", "archived", "paused"] as const)
    assert.deepEqual(
      planAds(
        [{ ...c, state }],
        assets,
        { page: "other", slots: ["top"] },
        now,
      ),
      [],
    );
  assert.deepEqual(
    planAds([c], assets, { page: "home", slots: ["top"], preview: true }, now),
    [],
  );
  for (const bad of [
    { ...asset, width: 971 },
    { ...asset, kind: "animated" as const },
    { ...asset, kind: "video" as const },
  ])
    assert.ok(campaignReadiness(c.data, [bad, narrow, mobile]).length);
  assert.ok(
    campaignReadiness({ ...c.data, creativeReviewed: false }, assets).length,
  );
  assert.deepEqual(
    campaignReadiness(c.data, [
      { ...narrow, width: 728 },
      asset,
      { ...mobile, height: 50 },
    ]),
    [],
  );
});
test("saved preview renders its draft in every slot without measurement", async () => {
  const { campaignPreviewPlan } = await import("./preview-plan");
  const c = campaign("draft");
  c.draft = { ...c.data, advertiser: "saved" };
  const { ads } = campaignPreviewPlan(
    c,
    assets,
    { page: "home", slots: ["top", "home:id"] },
    now,
  );
  assert.equal(ads.length, 2);
  assert.ok(
    ads.every(
      (a) =>
        !a.turns[0].token && a.turns[0].campaign.data.advertiser === "saved",
    ),
  );
  assert.notEqual(c.data.advertiser, "saved");
});
test("unsafe destinations, fake countdowns and inverted schedules fail validation", () => {
  const c = campaign("a");
  for (const patch of [
    { destination: "javascript:alert(1)" },
    { destination: "https://user:password@example.test" },
    { countdown: true, endsAt: null },
    { endsAt: "2026-11-01T12:00:00.000Z" },
  ])
    assert.equal(
      campaignSchema.safeParse({ ...c.data, ...patch }).success,
      false,
    );
});
test("article midpoint avoids headings, nested lists and image-caption pairs", () => {
  const p = {
    type: "paragraph",
    content: [{ type: "text", text: "word ".repeat(130) }],
  };
  assert.deepEqual(articleAdBoundaries({ type: "doc", content: [p] }), []);
  assert.deepEqual(
    articleAdBoundaries({
      type: "doc",
      content: [p, p, { type: "heading" }, p, p, p, p],
    }),
    [3],
  );
  assert.deepEqual(
    articleAdBoundaries({
      type: "doc",
      content: [
        { type: "bulletList", content: [p, p, p] },
        { type: "image" },
        p,
      ],
    }),
    [],
  );
});
test("one top-level ad marker overrides the nearest word midpoint and never becomes editorial copy", async () => {
  const { isTiptapDocument, hasMeaningfulTiptapContent } = await import(
    "@/features/articles/validation/article-validation"
  );
  const { getTiptapPlainText } = await import(
    "@/features/articles/lib/article-text"
  );
  const p = (n: number) => ({
    type: "paragraph",
    content: [{ type: "text", text: "word ".repeat(n) }],
  });
  const marker = { type: "adBreak" },
    doc = { type: "doc" as const, content: [p(1), p(1), p(10), p(12)] };
  assert.deepEqual(articleAdBoundaries(doc), [2]);
  const manual = { ...doc, content: [p(1), marker, ...doc.content.slice(1)] };
  assert.deepEqual(articleAdBoundaries(manual), [1]);
  assert.equal(getTiptapPlainText(manual), getTiptapPlainText(doc));
  assert.ok(isTiptapDocument(manual));
  assert.ok(!hasMeaningfulTiptapContent({ ...doc, content: [marker] }));
  for (const content of [
    [marker, marker],
    [{ type: "blockquote", content: [marker] }],
    [{ ...marker, attrs: { url: "https://example.test" } }],
  ])
    assert.equal(isTiptapDocument({ ...doc, content }), false);
});
test("many manual breaks and zero or evenly spaced automatic breaks preserve editorial blocks", async () => {
  const { articlePositions } = await import("./article-slots");
  const { isTiptapDocument } = await import(
    "@/features/articles/validation/article-validation"
  );
  const p = {
    type: "paragraph",
    content: [{ type: "text", text: "A paragraph." }],
  };
  const doc = {
    type: "doc" as const,
    content: Array.from({ length: 8 }, () => p),
  };
  assert.deepEqual(
    articleAdBoundaries(doc, { mode: "auto", count: 3 }),
    [1, 3, 5],
  );
  assert.deepEqual(
    articlePositions(doc, { mode: "manual", count: 1 }).slots,
    [],
  );
  assert.deepEqual(articlePositions(doc, { mode: "auto", count: 0 }).slots, []);
  const manual = {
    ...doc,
    content: doc.content.flatMap((node, i) =>
      i % 2 === 0 ? [node, { type: "adBreak" }] : [node],
    ),
  };
  assert.ok(isTiptapDocument(manual));
  assert.deepEqual(articleAdBoundaries(manual), [1, 4, 7, 10]);
  assert.deepEqual(articleAdBoundaries(manual, { mode: "auto", count: 1 }), [
    5,
  ]);
  assert.deepEqual(articlePositions({ ...doc, content: [p] }).slots, [
    "article:footer",
  ]);
});
