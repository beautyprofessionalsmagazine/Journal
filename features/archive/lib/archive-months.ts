import { getArticleDates } from "@/features/articles/lib/article-dates";
import type { Article } from "@/features/articles/types/article";

type DatedArticle = Pick<Article, "createdAt" | "publishedAt" | "updatedAt">;

/** Archive navigation follows the same UTC publication calendar as each story. */
export function groupArchiveByMonth<T extends DatedArticle>(articles: T[]) {
  const months = new Map<string, { id: string; label: string; articles: T[] }>();
  const sorted = [...articles].sort((a, b) =>
    getArticleDates(b).published.getTime() - getArticleDates(a).published.getTime(),
  );
  for (const article of sorted) {
    const date = getArticleDates(article).published;
    const id = `month-${date.toISOString().slice(0, 7)}`;
    let month = months.get(id);
    if (!month) {
      month = {
        id,
        label: new Intl.DateTimeFormat("en-US", {
          month: "long", year: "numeric", timeZone: "UTC",
        }).format(date),
        articles: [],
      };
      months.set(id, month);
    }
    month.articles.push(article);
  }
  return [...months.values()];
}
