import { test } from "node:test";
import assert from "node:assert/strict";
import { labelInk } from "./banner-style";

test("disclosures use the prescribed light and dark inks on the reference edges", () => {
  assert.equal(labelInk("#380D1B"), "#f6ece6");
  assert.equal(labelInk("#fff1dc"), "#2a1a1e");
  assert.equal(labelInk("#1a9cc0"), "#2a1a1e");
});

test("label contrast remains at least 4.5 even on midtones", () => {
  for (let i = 0; i < 256; i++) {
    const edge = "#" + i.toString(16).padStart(2, "0").repeat(3);
    const c = i / 255;
    const y = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    const ink = labelInk(edge);
    const inks: Record<string, number> = {
      "#ffffff": 1, "#000000": 0, "#f6ece6": 0.852969067, "#2a1a1e": 0.01324767,
    };
    const ratio = (Math.max(y, inks[ink]) + 0.05) / (Math.min(y, inks[ink]) + 0.05);
    assert.ok(ratio >= 4.5, edge + " with " + ink + " gave " + ratio);
  }
});
