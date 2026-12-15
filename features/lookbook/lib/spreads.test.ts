import assert from "node:assert/strict";
import { test } from "node:test";
import { magazineSpreads } from "./spreads";
test("cover, facing pages and back cover never skip or repeat a page", () => {
  for (const n of [1, 2, 3, 7, 64, 101]) {
    const spreads = magazineSpreads(n);
    assert.deepEqual(spreads[0], [null, 1]);
    if (n > 1) assert.deepEqual(spreads.at(-1), [n, null]);
    assert.deepEqual(
      spreads.flat().filter(Boolean),
      Array.from({ length: n }, (_, i) => i + 1),
    );
  }
  assert.deepEqual(magazineSpreads(64).slice(-2), [
    [62, 63],
    [64, null],
  ]);
});
