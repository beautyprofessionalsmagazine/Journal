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
        Все статьи
      </Link>
      <Link
        href="/admin/articles/categories"
        aria-current={active === "categories" ? "page" : undefined}
      >
        Категории
      </Link>
      <Link
        href="/admin/articles?tab=statistics"
        aria-current={active === "statistics" ? "page" : undefined}
      >
        Статистика
      </Link>
    </nav>
  );
}
