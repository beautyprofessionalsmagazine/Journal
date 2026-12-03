import type { CategorySettingsValue } from "@/features/categories/types/category-settings";

export type StatisticsArticle = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  status: string;
  views: number;
  manualViews: number;
  viewCountMode: string;
};
export function articleMetrics(rows: StatisticsArticle[]) {
  const views = rows.reduce((sum, a) => sum + a.views, 0);
  return {
    articles: rows.length,
    published: rows.filter((a) => a.status === "published").length,
    drafts: rows.filter((a) => a.status === "draft").length,
    views,
    average: rows.length ? Math.round(views / rows.length) : 0,
    unread: rows.filter((a) => a.views === 0).length,
    manual: rows.filter((a) => a.viewCountMode === "manual").length,
    displayed: rows.reduce(
      (sum, a) =>
        sum + (a.viewCountMode === "manual" ? a.manualViews : a.views),
      0,
    ),
  };
}
export function buildArticleStatistics(
  rows: StatisticsArticle[],
  settings: CategorySettingsValue[],
) {
  const names = [
    ...new Set([
      ...settings.map((c) => c.name),
      ...rows.map((a) => a.category),
    ]),
  ];
  return {
    totals: articleMetrics(rows),
    categories: names
      .map((name) => {
        const articles = rows.filter((a) => a.category === name);
        const category = settings.find((c) => c.name === name);
        return {
          name,
          color: category?.color,
          ...articleMetrics(articles),
          subcategories: (category?.subcategories || []).map((tag) => ({
            name: tag,
            color: category?.subcategoryColors[tag] || category?.color,
            ...articleMetrics(articles.filter((a) => a.tags.includes(tag))),
          })),
          unassigned: articleMetrics(
            articles.filter(
              (a) => !a.tags.some((t) => category?.subcategories.includes(t)),
            ),
          ),
        };
      })
      .sort((a, b) => b.views - a.views || a.name.localeCompare(b.name)),
    top: [...rows]
      .filter((a) => a.views > 0)
      .sort((a, b) => b.views - a.views || a.id.localeCompare(b.id))
      .slice(0, 10),
  };
}
