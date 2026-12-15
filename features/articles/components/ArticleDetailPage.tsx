import { AdUnit } from "@/features/advertising/components/AdUnit";
import { getPublicAdPlan } from "@/features/advertising/server/queries";
import type { AdSelection } from "@/features/advertising/lib/model";
import { getArticleLayout } from "@/features/articles/lib/article-layout";
import { ArticleOpening } from "./ArticleOpening";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleBody } from "@/features/articles/components/ArticleBody";
import { ArticleGrid } from "@/features/articles/components/ArticleGrid";
import { ArticleViewTracker } from "@/features/articles/components/ArticleViews";
import { getDisplayedArticleViews } from "@/features/articles/lib/article-views";
import { getArticleJsonLd } from "@/features/articles/seo/article-seo";
import {
  getPublishedArticleBySlug,
  getRelatedArticles,
} from "@/features/articles/server/article-queries";
import type {
  Article,
  TiptapDocument,
} from "@/features/articles/types/article";
import { getCategoryByName } from "@/features/categories/server/categories";
import type { CategoryName } from "@/features/categories/types/category.types";
import { JsonLd } from "@/shared/components/seo/JsonLd";
import { ButtonLink } from "@/shared/components/ui";
import type { BreadcrumbItem } from "@/shared/seo/json-ld";

type ArticleDetailPageProps = {
  slug: string;
};

export async function ArticleDetailPage({ slug }: ArticleDetailPageProps) {
  const article = await getPublishedArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  return (
    <ArticlePresentation
      article={article}
      relatedArticles={await getRelatedArticles(article)}
      ads={await getPublicAdPlan()}
    />
  );
}

export function ArticlePresentation({
  article,
  relatedArticles = [],
  preview = false,
  ads = [],
  previewBody,
}: {
  article: Article;
  relatedArticles?: Article[];
  preview?: boolean;
  ads?: AdSelection[];
  previewBody?:React.ReactNode;
}) {
  const variant = getArticleLayout(article);
  const categoryHref =
    getCategoryByName(article.category as CategoryName)?.href ??
    `/category/${article.category.toLowerCase()}`;
  // One trail drives both the visible breadcrumb and the BreadcrumbList
  // structured data, so the two can never disagree.
  const breadcrumbs: BreadcrumbItem[] = [
    { name: "Home", path: "/" },
    { name: article.category, path: categoryHref },
    { name: article.title, path: `/articles/${article.slug}` },
  ];

  return (
    <main className="bg-[var(--surface-default)]">
      {!preview && <JsonLd data={getArticleJsonLd(article, breadcrumbs)} />}
      <ArticleViewTracker
        disabled={preview}
        id={article.id}
        initialViews={getDisplayedArticleViews(article)}
        key={article.id}
      >
        <article className={`article-detail article-${variant}`}>
          <ArticleOpening
            article={article}
            breadcrumbs={breadcrumbs}
            preview={preview}
          />

          <section className="border-t border-black px-[var(--page-padding)] py-[var(--section-space)]">
            {previewBody ?? <ArticleBody
              preview={preview}
              ads={ads}
              content={article.contentJson as TiptapDocument | null}
            />}
          </section>

          {ads
            .filter((ad) => ad.slot === "article:footer")
            .map((ad) => (
              <div className="site-container py-8" key={ad.slot}>
                <AdUnit ad={ad} preview={preview} />
              </div>
            ))}
          <footer className="mx-auto flex max-w-[54rem] flex-col gap-5 border-t border-black px-[var(--page-padding)] py-10 sm:flex-row sm:items-center sm:justify-between">
            <ButtonLink href="/articles" variant="secondary">
              Return to all stories
            </ButtonLink>
          </footer>
        </article>
      </ArticleViewTracker>

      <section className="border-t border-black bg-[var(--surface-alt)] py-[var(--section-space)]">
        <div className="site-container">
          <div className="mb-[clamp(2.5rem,5vw,5rem)] flex flex-col gap-4 border-b border-black pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="editorial-kicker mb-2 text-[var(--text-muted)]">
                Continue reading
              </p>
              <h2 className="section-title">Related Stories</h2>
            </div>
            <Link
              className="focus-ring inline-flex min-h-11 items-center text-xs font-semibold uppercase tracking-[0.08em]"
              href={categoryHref}
            >
              More in {article.category}
            </Link>
          </div>
          <ArticleGrid
            articles={relatedArticles}
            emptyDescription="New related stories will appear here as the magazine grows."
            emptyTitle="No related articles yet"
            prioritizeFirst={false}
          />
        </div>
      </section>
    </main>
  );
}
