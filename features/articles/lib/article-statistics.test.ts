import test from "node:test";
import assert from "node:assert/strict";
import {
  articleMetrics,
  buildArticleStatistics,
  type StatisticsArticle,
} from "./article-statistics";
const rows: StatisticsArticle[] = [
  {
    id: "a",
    title: "One",
    category: "Beauty",
    tags: ["Skin", "Hair"],
    status: "published",
    views: 30,
    manualViews: 900,
    viewCountMode: "manual",
  },
  {
    id: "b",
    title: "Two",
    category: "Beauty",
    tags: ["Unconfigured"],
    status: "draft",
    views: 0,
    manualViews: 100,
    viewCountMode: "actual",
  },
  {
    id: "c",
    title: "Three",
    category: "Other",
    tags: ["Skin"],
    status: "published",
    views: 10,
    manualViews: 0,
    viewCountMode: "actual",
  },
];
test("statistics separate measured traffic from displayed counters and handle empty inventory", () => {
  assert.deepEqual(articleMetrics(rows), {
    articles: 3,
    published: 2,
    drafts: 1,
    views: 40,
    average: 13,
    unread: 1,
    manual: 1,
    displayed: 910,
  });
  assert.equal(articleMetrics([]).average, 0);
  assert.equal(articleMetrics([]).views, 0);
});
test("subcategory overlap stays within its category without double counting category totals", () => {
  const result = buildArticleStatistics(rows, [
    {
      name: "Beauty",
      color: "#69447d",
      subcategories: ["Skin", "Hair", "Empty"],
      subcategoryColors: {},
    },
    {
      name: "Living",
      color: "#716126",
      subcategories: [],
      subcategoryColors: {},
    },
  ]);
  const beauty = result.categories.find((c) => c.name === "Beauty")!;
  assert.equal(beauty.views, 30);
  assert.equal(beauty.subcategories[0].views, 30);
  assert.equal(beauty.subcategories[1].views, 30);
  assert.equal(beauty.subcategories[2].articles, 0);
  assert.equal(beauty.unassigned.articles, 1);
  assert.equal(result.categories.find((c) => c.name === "Living")?.articles, 0);
  assert.equal(result.categories.find((c) => c.name === "Other")?.views, 10);
  assert.deepEqual(
    result.top.map((a) => a.id),
    ["a", "c"],
  );
  assert.equal(result.totals.views, 40);
});
