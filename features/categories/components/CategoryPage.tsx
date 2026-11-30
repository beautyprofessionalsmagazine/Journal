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
    <main className="bg-white">
      {!filtered ? <JsonLd data={getCategoryJsonLd(category)} /> : null}
      <section className="site-container py-[var(--section-space)]">
        <header className="reveal grid gap-6 border-b border-black pb-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end" suppressHydrationWarning>
          <div>
            <p className="editorial-kicker mb-3 text-[var(--text-muted)]">
              Journal section
            </p>
            <h1 className="page-title">
            {filters?.tag || category.name}
            </h1>
          </div>
          <p className="max-w-xl text-[clamp(1rem,1.8vw,1.25rem)] leading-8 text-[var(--text-muted)] lg:justify-self-end">
            {category.description}
          </p>
        </header>
        <div className="mt-6">
          <ArticleExplorer
            filters={filters}
            fixedCategory={filters?.tag || category.name}
            title=""
            editorial
          />
        </div>
      </section>
    </main>
  );
}
