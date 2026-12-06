import {test} from "node:test";
import {strict as assert} from "node:assert";
import {sectionTypes, SECTION_REGISTRY, LAYOUT_VARIANTS} from "./registry";

test("every available homepage section offers at least three registered compositions", () => {
  for (const type of sectionTypes.filter(type => !["events", "pageContent", "adPlacement"].includes(type))) {
    assert.ok(SECTION_REGISTRY[type].variants.length >= 3, type);
    for (const variant of SECTION_REGISTRY[type].variants) assert.ok(LAYOUT_VARIANTS[variant], variant);
  }
});
