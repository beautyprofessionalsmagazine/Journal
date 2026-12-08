import { EditorialTitle } from "@/shared/components/public/EditorialTitle";
import { ArticleExplorer } from "@/features/articles/components/ArticleExplorer";
import { hasActiveArticleFilters } from "@/features/articles/server/article-filter-params";
import type { PublishedArticleFilters } from "@/features/articles/server/article-queries";
import { JsonLd } from "@/shared/components/seo/JsonLd";
import { pageJsonLd } from "@/shared/seo/json-ld";

type ArticlesPageProps = {
  filters?: PublishedArticleFilters;
};

export function ArticlesPage({ filters }: ArticlesPageProps) {
  const filtered = hasActiveArticleFilters(filters ?? {});

  return (
    <main className="bg-[var(--surface-default)]">
      {!filtered ? (
        <JsonLd
          data={pageJsonLd({
            path: "/articles",
            name: "Articles",
            description:
              "Interviews, professional notes, culture stories, and style coverage from Beauty Professionals Magazine.",
            type: "CollectionPage",
          })}
        />
      ) : null}
      <section className="site-container py-8">
        <header className="collection-heading">
          <EditorialTitle as="h1" uppercase>
            Stories
          </EditorialTitle>
          <p>
            Read the latest interviews, professional notes, culture stories, and
            style coverage.
          </p>
        </header>
        <div className="mt-6">
          <ArticleExplorer filters={filters} title="" editorial />
        </div>
      </section>
    </main>
  );
}
