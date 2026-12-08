import { strict as assert } from "node:assert";
import { test } from "node:test";
import { adminSections, sectionIsActive, workspaceActions } from "./navigation";
test("ribbon routes are unique and Overview only matches exactly", () => {
  assert.equal(new Set(adminSections.map((s) => s.href)).size, 8);
  assert.equal(new Set(adminSections.map((s) => s.icon)).size, 8);
  assert.equal(sectionIsActive("/admin/articles/123/edit", "/admin"), false);
  assert.equal(
    sectionIsActive("/admin/articles/123/edit", "/admin/articles"),
    true,
  );
  assert.equal(
    sectionIsActive("/admin/articles-extra", "/admin/articles"),
    false,
  );
});
test("article shortcuts preserve search/category/view, reset pages and own status", () => {
  const links = workspaceActions(
    "articles",
    "q=beauty&category=Culture&view=grid&page=4&status=published",
  );
  const draft = new URL(links[1].href, "https://local.test");
  assert.equal(draft.searchParams.get("q"), "beauty");
  assert.equal(draft.searchParams.get("category"), "Culture");
  assert.equal(draft.searchParams.get("view"), "grid");
  assert.equal(draft.searchParams.get("status"), "draft");
  assert.equal(draft.searchParams.has("page"), false);
  assert.equal(new URL(links[0].href, draft).searchParams.has("status"), false);
  const stats = new URL(links[3].href, draft);
  assert.equal(stats.searchParams.get("sort"), "views");
  assert.equal(stats.searchParams.get("tab"), "statistics");
});
test("advertising shortcuts retain campaign filters and period without unrelated parameters", () => {
  const links = workspaceActions(
    "advertising",
    "status=draft&days=7&q=Test&page=9&returnTo=https://external.test",
    true,
  );
  const url = new URL(links[3].href, "https://local.test");
  assert.equal(links[3].label, "Календарь");
  assert.equal(url.searchParams.get("tab"), "calendar");
  assert.equal(url.searchParams.get("status"), "draft");
  assert.equal(url.searchParams.get("days"), "7");
  assert.equal(url.searchParams.has("page"), false);
  assert.equal(url.searchParams.has("returnTo"), false);
  assert.equal(workspaceActions("layout", "").length, 5);
});

test("analytics shortcuts retain a supported period and link to real report routes", () => {
  const links = workspaceActions("analytics", "days=7&q=unrelated");
  assert.equal(links.length, 6);
  assert.equal(links[4].href, "/admin/analytics/distribution?days=7");
  assert.equal(workspaceActions("analytics", "days=999")[0].href, "/admin/analytics?days=30");
});
