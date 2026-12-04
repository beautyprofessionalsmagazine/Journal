import { Files, Shapes, ChartNoAxesCombined } from "lucide-react";
import Link from "next/link";
export function ArticleWorkspaceNav({
  active,
  articlesHref = "/admin/articles",
}: {
  active: "articles" | "categories" | "statistics";
  articlesHref?: string;
}) {
  return (
    <nav className="article-library-tabs" aria-label="Работа со статьями">
      <Link
        href={articlesHref}
        aria-current={active === "articles" ? "page" : undefined}
      >
        <Files size={16} aria-hidden="true" /> Все статьи
      </Link>
      <Link
        href="/admin/articles/categories"
        aria-current={active === "categories" ? "page" : undefined}
      >
        <Shapes size={16} aria-hidden="true" /> Категории
      </Link>
      <Link
        href="/admin/articles?tab=statistics"
        aria-current={active === "statistics" ? "page" : undefined}
      >
        <ChartNoAxesCombined size={16} aria-hidden="true" /> Статистика
      </Link>
    </nav>
  );
}
