import { EditorialTitle } from "@/shared/components/public/EditorialTitle";
import { notFound } from "next/navigation";

import { ArticleExplorer } from "@/features/articles/components/ArticleExplorer";
import { hasActiveArticleFilters } from "@/features/articles/server/article-filter-params";
import type { PublishedArticleFilters } from "@/features/articles/server/article-queries";
import { getCategoryJsonLd } from "@/features/categories/seo/category-seo";
import { getCategoryBySlug } from "@/features/categories/server/categories";
import { JsonLd } from "@/shared/components/seo/JsonLd";

type CategoryPageProps = {
  filters?: PublishedArticleFilters;
  slug: string;
};

export function CategoryPage({ filters, slug }: CategoryPageProps) {
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const filtered = hasActiveArticleFilters(filters ?? {});

  return (
    <main className={`category-editorial category-${slug}`}>
      {!filtered ? <JsonLd data={getCategoryJsonLd(category)} /> : null}
      <section className="site-container py-[var(--section-space)]">
        <header className="collection-heading">
          <EditorialTitle as="h1" uppercase>
            {category.name}
          </EditorialTitle>
          <p>{category.description}</p>
        </header>
        <div className="mt-6">
          <ArticleExplorer
            filters={filters}
            fixedCategory={category.name}
            title=""
            editorial
          />
        </div>
      </section>
    </main>
  );
}
