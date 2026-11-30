import { test } from "node:test";
import assert from "node:assert/strict";
import {
  planAds,
  effectiveStatus,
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
  width: 300,
  height: 250,
};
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
      desktopAssetId: asset.id,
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
test("start inclusive, end exclusive; paused, archived and draft never serve", () => {
  const c = campaign("a");
  assert.equal(effectiveStatus(c, now), "live");
  assert.equal(effectiveStatus(c, new Date(now.getTime() - 1)), "scheduled");
  assert.equal(effectiveStatus(c, new Date(c.data.endsAt!)), "ended");
  for (const state of ["paused", "archived", "draft"] as const)
    assert.equal(
      planAds(
        [{ ...c, state }],
        [asset, mobile],
        { page: "home", slots: ["home:latest"] },
        now,
      ).length,
      0,
    );
});
test("all four valid formats and nonpaid promotions share one deterministic two-unit budget", () => {
  const topArt = {
    ...asset,
    id: "00000000-0000-4000-8000-000000000004",
    height: 90,
  };
  const topMobile = {
    ...mobile,
    id: "00000000-0000-4000-8000-000000000005",
    width: 320,
    height: 100,
  };
  const movie: Asset = {
    ...asset,
    id: "00000000-0000-4000-8000-000000000006",
    kind: "video",
    mime: "video/mp4",
    width: 1280,
    height: 720,
  };
  const all = [asset, mobile, topArt, topMobile, movie];
  const candidates = [
    campaign("top", {
      format: "top",
      paid: false,
      slots: ["top"],
      desktopAssetId: topArt.id,
      mobileAssetId: topMobile.id,
    }),
    campaign("section", { priority: 2 }),
    campaign("inline", {
      format: "inline",
      slots: ["article:1"],
      desktopAssetId: mobile.id,
    }),
    campaign("video", {
      format: "video",
      slots: ["home:about", "article:2"],
      desktopAssetId: movie.id,
      posterAssetId: mobile.id,
    }),
  ];
  for (const c of candidates)
    assert.deepEqual(campaignReadiness(c.data, all), []);
  assert.deepEqual(
    planAds(
      candidates.reverse(),
      all,
      {
        page: "home",
        slots: ["top", "home:latest", "article:1", "home:about", "article:2"],
      },
      now,
    ).map((a) => a.campaign.id),
    ["top", "section"],
  );
  assert.deepEqual(
    planAds(
      candidates,
      all,
      { page: "article", slots: ["top", "article:1", "article:2"] },
      now,
    ).map((a) => a.campaign.id),
    ["top", "inline"],
  );
  assert.equal(
    planAds(
      candidates.filter((c) => c.id === "video"),
      all,
      { page: "home", slots: ["home:about"] },
      now,
    ).length,
    1,
  );
});
test("campaign deduplication and target intersection are applied before allocation", () => {
  const c = campaign("a", { slots: ["home:latest", "home:about"] });
  assert.equal(
    planAds([c], [asset, mobile], { page: "home", slots: c.data.slots }, now)
      .length,
    1,
  );
  const targeted = campaign("b", {
    categories: ["Nails"],
    articleIds: ["00000000-0000-4000-8000-000000000003"],
    format: "inline",
    desktopAssetId: mobile.id,
    slots: ["article:1"],
  });
  assert.equal(
    planAds(
      [targeted],
      [asset, mobile],
      {
        page: "article",
        category: "Hair",
        articleId: targeted.data.articleIds[0],
        slots: ["article:1"],
      },
      now,
    ).length,
    0,
  );
  assert.equal(
    planAds(
      [targeted],
      [asset, mobile],
      {
        page: "article",
        category: "Nails",
        articleId: targeted.data.articleIds[0],
        slots: ["article:1"],
      },
      now,
    ).length,
    1,
  );
});
test("previews, missing mobile, missing assets and unreviewed creatives never serve", () => {
  const c = campaign("a");
  assert.equal(
    planAds(
      [c],
      [asset, mobile],
      { page: "home", slots: c.data.slots, preview: true },
      now,
    ).length,
    0,
  );
  assert.ok(
    campaignReadiness({ ...c.data, mobileAssetId: null }, [asset]).length,
  );
  assert.ok(
    campaignReadiness({ ...c.data, creativeReviewed: false }, [asset, mobile])
      .length,
  );
  assert.equal(
    planAds([c], [], { page: "home", slots: c.data.slots }, now).length,
    0,
  );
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
test("article slots avoid short documents, headings, nested lists and image-caption pairs", () => {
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
    [1, 4],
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
