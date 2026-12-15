import { test } from "node:test";
import assert from "node:assert/strict";
import type { Lookbook } from "@/features/lookbook/types/lookbook";
import { editionYear } from "./editions";

function issue(month: number, year = 2026, file = "replacement.pdf"): Lookbook {
  return {
    id: `${year}-${month}`,
    issueMonth: month,
    issueYear: year,
    fileName: file,
    fileUrl: `/issues/${file}`,
    fileSize: 1024,
    pageCount: 52,
    updatedAt: new Date(0),
  };
}

test("the newest year reads chronologically with real gaps, leaving reader order intact", () => {
  const archive = [issue(9), issue(7), issue(6), issue(12, 2025)];
  const result = editionYear(archive);
  assert.equal(result.heading, "Three editions");
  assert.deepEqual(
    result.editions.map((e) => e.number),
    ["01", "02", "03"],
  );
  assert.deepEqual(
    result.editions.map((e) => e.label),
    ["June 2026", "July 2026", "September 2026"],
  );
  assert.deepEqual(
    result.months.filter((m) => m.empty).map((m) => m.label),
    ["Aug"],
  );
  assert.equal(archive[0].issueMonth, 9);
});

test("only the curated double issue gets both months and the chosen interior pages", () => {
  const double = issue(
    12,
    2026,
    "00dabf12-d1b0-4bab-b07a-0f55dea43f5a-ZiwTaaZJb9HdjCkJqZ7Zhm89vzb01l.pdf",
  );
  const [edition] = editionYear([double]).editions;
  assert.deepEqual(edition.months, [11, 12]);
  assert.equal(edition.label, "November–December 2026");
  assert.match(edition.images!.left, /2026-11-12\/18.webp$/);
  const [replacement] = editionYear([issue(12)]).editions;
  assert.deepEqual(replacement.months, [12]);
  assert.equal(replacement.images, undefined);
});

test("empty and future archives do not inherit dates or artwork from the reference", () => {
  assert.deepEqual(editionYear([]).months, []);
  const future = editionYear([5, 4, 3, 2, 1].map((m) => issue(m, 2027)));
  assert.equal(future.editions[4].statement.body, "52 pages");
  assert.ok(future.editions.every((e) => !e.images));
});
