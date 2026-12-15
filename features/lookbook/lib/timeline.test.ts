import assert from "node:assert/strict";
import { test } from "node:test";
import { timeline } from "./timeline";
import type { Lookbook } from "../types/lookbook";
test("preserves gaps and distinct records even when a named range overlaps", () => {
  const set = [11, 9, 7, 6].map(
    (issueMonth) =>
      ({
        issueYear: 2026,
        issueMonth,
        issuedOn: "2026-11-01",
        title: "November–December 2026",
      }) as Lookbook,
  );
  const slots = timeline(set);
  assert.deepEqual(
    slots.map((s) => s.issue?.issueMonth),
    [6, 7, undefined, 9, undefined, 11],
  );
  assert.equal(slots.at(-1)?.double, true);
  assert.equal(
    timeline([...set, { ...set[0], issueMonth: 12 }]).at(-2)?.double,
    false,
  );
});
