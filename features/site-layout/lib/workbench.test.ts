import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LAYOUT, defaultLayout, layoutSchema, SECTION_REGISTRY, LAYOUT_VARIANTS, createSection } from "./registry";
import { PAGE_REGISTRY, pageKeyForPath } from "./pages";
test("real route inventory uses one shared article template and independent category records", () => {
  assert.equal(pageKeyForPath("/articles/a"), "article");
  assert.equal(pageKeyForPath("/articles/b"), "article");
  assert.equal(pageKeyForPath("/shopping"), "category:shopping");
  assert.equal(pageKeyForPath("/admin"), undefined);
  for (const page of PAGE_REGISTRY) assert.ok(layoutSchema.safeParse(defaultLayout(page.key)).success, page.key);
});
test("legacy homepage JSON remains valid; layouts preserve content and independent names", () => {
  const legacy = JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
  legacy.sections.forEach((s: { name?: string }) => delete s.name);
  assert.ok(layoutSchema.safeParse(legacy).success);
  const section = createSection("latestStories", 0);
  section.name = "Our desk"; section.copy.title = "This week";
  const changed = { ...section, variant: "twoColumn" };
  assert.deepEqual(changed.contentSource, section.contentSource);
  assert.equal(changed.name, section.name); assert.deepEqual(changed.copy, section.copy);
  assert.ok(layoutSchema.safeParse({ ...DEFAULT_LAYOUT, sections: [changed] }).success);
  for (const definition of Object.values(SECTION_REGISTRY)) for (const id of definition.variants) assert.ok(LAYOUT_VARIANTS[id], id);
});
test("route content and section compatibility are server enforced, defaults are immutable by editing", () => {
  const layout = defaultLayout("about");
  layout.sections[0].enabled = false;
  assert.equal(layoutSchema.safeParse(layout).success, false);
  layout.sections = [createSection("hero", 0)];
  assert.equal(layoutSchema.safeParse(layout).success, false);
  assert.equal(layoutSchema.safeParse({ ...DEFAULT_LAYOUT, pageKey: "fake" }).success, false);
  const home = defaultLayout(); home.sections[0].copy.title = "Local";
  assert.notEqual(DEFAULT_LAYOUT.sections[0].copy.title, "Local");
});
