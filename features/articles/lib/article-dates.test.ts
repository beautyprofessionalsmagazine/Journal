import { test } from "node:test";
import assert from "node:assert/strict";
import { formatArticleDate } from "./article-dates";
test("publication dates use the same UTC calendar day near midnight", () => {
 const date = "2026-08-26T03:02:00.000Z";
 assert.equal(formatArticleDate(date), "August 26, 2026");
 assert.equal(formatArticleDate(new Date(date), "short"), "Aug 26, 2026");
});
