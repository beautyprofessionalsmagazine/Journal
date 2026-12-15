import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LAYOUT, createSection, type SectionConfig } from "./registry";
import { homeAdSlots } from "./home-ad-slots";
import { publicationErrors } from "./resolve";
const inventory = {
  articles: [],
  issues: [],
  partnerCount: 0,
  distributionCount: 0,
};
const hero = createSection("hero", 0),
  about = createSection("aboutMagazine", 1),
  end = createSection("advertiseCTA", 2),
  ad = createSection("adPlacement", 3);
function layout(...sections: SectionConfig[]) {
  return {
    ...DEFAULT_LAYOUT,
    sections: sections.map((s, order) => ({ ...s, order })),
  };
}
test("automatic and explicit gaps never split the camera scene, including after content disappears", () => {
  assert.deepEqual(homeAdSlots(layout(hero, about, end), inventory), [
    "top",
    "home:" + about.id,
  ]);
  for (const sections of [
    [hero, ad, about, end],
    [hero, ad, { ...end, enabled: false }, about],
    [hero, ad, createSection("interviews", 4), about],
    [ad, hero, about],
    [hero, about, ad],
    [hero, about, ad, createSection("adPlacement", 5), end],
  ]) {
    const draft = { ...layout(...sections), automaticAds: false };
    assert.deepEqual(homeAdSlots(draft, inventory), ["top"]);
    assert.ok(publicationErrors(draft, inventory).length);
  }
});
test("manual breaks follow order and visibility independently of the top banner", () => {
  const draft = {
    ...layout(hero, about, ad, end),
    automaticAds: false,
    headerAd: false,
  };
  assert.deepEqual(publicationErrors(draft, inventory), []);
  assert.deepEqual(homeAdSlots(draft, inventory), ["home:" + ad.id]);
  assert.deepEqual(
    homeAdSlots(
      { ...layout(hero, about, end), automaticAds: false },
      inventory,
    ),
    ["top"],
  );
  assert.deepEqual(
    homeAdSlots(
      {
        ...draft,
        sections: draft.sections.map((s) =>
          s.id === ad.id ? { ...s, enabled: false } : s,
        ),
      },
      inventory,
    ),
    [],
  );
});

test("partner, print and advertising transitions are indivisible", () => {
  const partners = createSection("partners", 1),
    print = createSection("distribution", 2);
  const stocked = { ...inventory, partnerCount: 3, distributionCount: 1 };
  assert.deepEqual(homeAdSlots(layout(partners, print, end), stocked), ["top"]);
  for (const sections of [
    [partners, ad, print, end],
    [partners, print, ad, end],
  ]) {
    const draft = { ...layout(...sections), automaticAds: false };
    assert.deepEqual(homeAdSlots(draft, stocked), ["top"]);
    assert.ok(publicationErrors(draft, stocked).length);
  }
});

test("article and listing templates have independent header and list positions", async () => {
  const { defaultLayout } = await import("./registry");
  assert.deepEqual(
    homeAdSlots(
      { ...defaultLayout("articles"), headerAd: false, listingAd: true },
      inventory,
    ),
    ["category:content"],
  );
  assert.deepEqual(
    homeAdSlots({ ...defaultLayout("article"), headerAd: false }, inventory),
    [],
  );
  assert.deepEqual(
    homeAdSlots(
      { ...defaultLayout("category:beauty"), listingAd: false },
      inventory,
    ),
    ["top"],
  );
});
