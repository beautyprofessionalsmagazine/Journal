import assert from "node:assert/strict";
import test from "node:test";
import { groupArchiveByMonth } from "./archive-months";

test("archive groups the publication calendar in UTC and preserves newest-first chronology", () => {
  const article = (id: string, publishedAt: string | null, createdAt = "2024-02-02Z") => ({
    id, publishedAt: publishedAt ? new Date(publishedAt) : null,
    createdAt: new Date(createdAt), updatedAt: new Date("2026-12-01Z"),
  });
  const source = [
    article("feb", null),
    article("may", "2025-04-30T23:30:00-07:00"),
    article("april", "2025-04-30T23:30:00Z"),
    article("newest", "2025-05-09T00:00:00Z"),
  ];
  const groups = groupArchiveByMonth(source);
  assert.deepEqual(groups.map(({ id, label }) => ({ id, label })), [
    { id: "month-2025-05", label: "May 2025" },
    { id: "month-2025-04", label: "April 2025" },
    { id: "month-2024-02", label: "February 2024" },
  ]);
  assert.deepEqual(groups[0].articles.map(({ id }) => id), ["newest", "may"]);
  assert.equal(source[0].id, "feb", "grouping never reorders the source records");
  assert.deepEqual(groupArchiveByMonth([]), []);
});
