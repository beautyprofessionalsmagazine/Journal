import { test } from "node:test";
import assert from "node:assert/strict";
import { measurablePath, durationLabel } from "./measurement";
test("anonymous measurement only accepts canonical public paths, without query data", () => {
  for (const path of ["/", "/articles/story", "/category/beauty", "/lookbook"])
    assert.equal(measurablePath(path), true, path);
  for (const path of [
    "/admin",
    "/admin/articles/id/preview",
    "/api/analytics/events",
    "/articles?email=private@example.test",
    "//host",
    "/unknown",
    "/articles/" + "a".repeat(600),
  ])
    assert.equal(measurablePath(path), false, path);
});
test("reading durations expose approximate minute and second units", () => {
  assert.equal(durationLabel(61200), "1 мин 1 с");
  assert.equal(durationLabel(0), "0 с");
});
