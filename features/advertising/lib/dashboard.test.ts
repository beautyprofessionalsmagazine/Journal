import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advertisingUrl,
  campaignChanged,
  campaignDisplay,
  filterCampaigns,
  safeAdvertisingReturn,
} from "./dashboard";
import type { Campaign, CampaignInput } from "./model";
const data: CampaignInput = {
  name: "Published",
  advertiser: "Brand",
  format: "section",
  paid: true,
  destination: "https://example.test",
  alt: "Artwork",
  cta: "Details",
  rotationSeconds: 25,
  rotationOrder: 0,
  wideAssetId: null,
  desktopAssetId: null,
  mobileAssetId: null,
  posterAssetId: null,
  captionAssetId: null,
  meaningfulAudio: false,
  transcript: "",
  startsAt: "2026-12-01T00:00:00.000Z",
  endsAt: null,
  countdown: false,
  priority: 80,
  pages: ["home"],
  categories: [],
  articleIds: [],
  slots: ["home:latest"],
  creativeReviewed: false,
};
const campaign: Campaign = {
  id: "test",
  version: 1,
  state: "active",
  data,
  updatedAt: "2026-12-01T00:00:00Z",
};
test("dashboard distinguishes unpublished changes independently of JSONB object key order", () => {
  const draft = Object.fromEntries(
    Object.entries(data).reverse(),
  ) as CampaignInput;
  assert.equal(campaignChanged({ ...campaign, draft }), false);
  assert.equal(
    campaignChanged({ ...campaign, draft: { ...draft, name: "Draft" } }),
    true,
  );
});
test("published data remains authoritative while draft names remain searchable", () => {
  const draft = {
    ...data,
    name: "Черновик",
    priority: 5,
    startsAt: "2027-01-01T00:00:00.000Z",
  };
  const c = { ...campaign, draft };
  assert.equal(campaignDisplay(c).priority, 80);
  assert.equal(
    filterCampaigns([c], { q: "черновик", status: "active" }).length,
    1,
  );
  assert.equal(filterCampaigns([c], { status: "paused" }).length, 0);
  assert.equal(campaignDisplay({ ...c, state: "draft" }).priority, 5);
});
test("filter URLs preserve independent state, reset pagination and constrain return destinations", () => {
  const url = advertisingUrl(
    { q: "Сияние & уход", status: "paused", days: "7", page: "4" },
    { sort: "priority", page: undefined },
  );
  const parsed = new URL(url, "https://example.test");
  assert.equal(parsed.searchParams.get("q"), "Сияние & уход");
  assert.equal(parsed.searchParams.get("days"), "7");
  assert.equal(parsed.searchParams.has("page"), false);
  assert.equal(safeAdvertisingReturn(url), url);
  for (const invalid of [
    "https://evil.test",
    "//evil.test",
    "/admin/advertising/new",
    "/admin/articles",
    "/admin/advertising#test",
  ])
    assert.equal(safeAdvertisingReturn(invalid), "/admin/advertising");
});
