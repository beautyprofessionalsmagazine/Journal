import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LAYOUT,
  createSection,
  layoutSchema,
  type LayoutInventory,
} from "./registry";
import { availableDefault, publicationErrors, resolveLayout } from "./resolve";
import type { Article } from "@/features/articles/types/article";
const article = (
  n: number,
  tags: string[] = [],
  status: Article["status"] = "published",
): Article => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  title: `Story ${n}`,
  slug: `story-${n}`,
  category: "Beauty",
  author: "Author",
  description: null,
  coverImage: null,
  tags,
  status,
  publishedAt: new Date(2026, 0, n),
  createdAt: new Date(),
  updatedAt: new Date(),
  views: 0,
  manualViews: 0,
  viewCountMode: "actual",
  contentJson: null,
});
const inventory = (count: number): LayoutInventory => ({
  articles: Array.from({ length: count }, (_, i) =>
    article(i + 1, i === 0 ? ["Interview"] : []),
  ),
  issues: [],
  partnerCount: 3,
  distributionCount: 0,
});
test("default layout validates and resolves small inventories without duplicate stories", () => {
  assert.ok(layoutSchema.safeParse(DEFAULT_LAYOUT).success);
  for (let count = 0; count <= 6; count++) {
    const result = resolveLayout(DEFAULT_LAYOUT, inventory(count));
    const ids = result.flatMap((s) => s.articles.map((a) => a.id));
    assert.equal(ids.length, new Set(ids).size);
    assert.equal(
      publicationErrors(
        availableDefault(DEFAULT_LAYOUT, inventory(count)),
        inventory(count),
      ).length,
      0,
    );
  }
});
test("selected story is reserved before latest; drafts never render", () => {
  const latest = createSection("latestStories", 0);
  latest.contentSource.limit = 2;
  const selected = createSection("coverInterview", 1);
  selected.contentSource.mode = "selected";
  selected.contentSource.ids = [article(2).id];
  const i = inventory(4);
  i.articles.push(article(5, [], "draft"));
  const result = resolveLayout(
    { ...DEFAULT_LAYOUT, sections: [latest, selected] },
    i,
  );
  assert.equal(result[1].articles[0].id, article(2).id);
  assert.ok(
    !result.flatMap((s) => s.articles).some((a) => a.status === "draft"),
  );
});
test("unpublished selection falls back deterministically and reports warning", () => {
  const s = createSection("coverInterview", 0);
  s.contentSource.mode = "selected";
  s.contentSource.ids = [article(9).id];
  const r = resolveLayout(
    { ...DEFAULT_LAYOUT, sections: [s] },
    inventory(3),
  )[0];
  assert.equal(r.articles[0].id, article(3).id);
  assert.ok(r.warnings.length);
});
test("schema rejects unsafe copy, URLs, duplicate order, unknown section and invalid variant", () => {
  for (const patch of [
    { copy: { title: "<script>" } },
    { copy: { ctaHref: "https://evil.test" } },
    { type: "sql" },
    { variant: "arbitrary" },
  ]) {
    assert.equal(
      layoutSchema.safeParse({
        ...DEFAULT_LAYOUT,
        sections: [{ ...createSection("hero", 0), ...patch }],
      }).success,
      false,
    );
  }
  assert.equal(
    layoutSchema.safeParse({
      ...DEFAULT_LAYOUT,
      sections: [createSection("hero", 0), createSection("latestStories", 0)],
    }).success,
    false,
  );
});
test("events cannot publish and ordering is explicit", () => {
  const event = createSection("events", 0);
  event.enabled = true;
  assert.ok(
    publicationErrors({ ...DEFAULT_LAYOUT, sections: [event] }, inventory(2))
      .length,
  );
  const result = resolveLayout(
    {
      ...DEFAULT_LAYOUT,
      sections: [createSection("aboutMagazine", 2), createSection("hero", 0)],
    },
    inventory(0),
  );
  assert.equal(result[0].config.type, "hero");
});

test("legacy four-story lead gains a fourth supporting story without duplication", () => {
  const layout = structuredClone(DEFAULT_LAYOUT);
  const lead = layout.sections.find((s) => s.type === "coverInterview")!;
  lead.contentSource.limit = 4;
  const result = resolveLayout(layout, inventory(12));
  assert.equal(result.find((s) => s.config.id === lead.id)?.articles.length, 5);
  const ids = result.flatMap((s) => s.articles.map((a) => a.id));
  assert.equal(ids.length, new Set(ids).size);
});

test("illustrated hero leaves the real edition available to From the Magazine", () => {
  const content = inventory(12);
  content.issues = [
    {
      id: "edition",
      issueYear: 2026,
      issueMonth: 11,
      fileUrl: "/edition.pdf",
      fileName: "edition.pdf",
      fileSize: 100,
      updatedAt: new Date("2026-11-01"),
    },
  ];
  const result = resolveLayout(DEFAULT_LAYOUT, content);
  assert.equal(
    result.find((s) => s.config.type === "featureIssue")?.issue?.id,
    "edition",
  );
  assert.equal(DEFAULT_LAYOUT.sections[1].type, "aboutMagazine");
  assert.equal(DEFAULT_LAYOUT.sections.at(-1)?.type, "advertiseCTA");
});

test("the wide pick wins a duplicate selection and never exposes a draft", () => {
  const feature = createSection("featureIssue", 1);
  const earlier = createSection("latestStories", 0);
  for (const section of [earlier, feature]) {
    section.contentSource.mode = "selected";
    section.contentSource.ids = [article(2).id];
  }
  const layout = { ...DEFAULT_LAYOUT, sections: [earlier, feature] };
  const items = inventory(3);
  const result = resolveLayout(layout, items);
  assert.equal(result[1].articles[0].id, article(2).id);
  assert.ok(!result[0].articles.some((a) => a.id === article(2).id));
  items.articles[1].status = "draft";
  assert.ok(
    !resolveLayout(layout, items)
      .flatMap((s) => s.articles)
      .some((a) => a.id === article(2).id),
  );
});
