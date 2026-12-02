import { AdUnit } from "@/features/advertising/components/AdUnit";
import { getPublicAdPlan } from "@/features/advertising/server/queries";
import type { AdSelection } from "@/features/advertising/lib/model";
import { getArticleLayout } from "@/features/articles/lib/article-layout";
import { ArticleShare } from "./ArticleShare";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleBody } from "@/features/articles/components/ArticleBody";
import { ArticleGrid } from "@/features/articles/components/ArticleGrid";
import { ArticleHeroMedia } from "@/features/articles/components/ArticleHeroMedia";
import { ArticleMetadata } from "@/features/articles/components/ArticleMetadata";
import { ArticleViewTracker } from "@/features/articles/components/ArticleViews";
import { getDisplayedArticleViews } from "@/features/articles/lib/article-views";
import { TagBadge } from "@/features/articles/components/TagBadge";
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
import { Breadcrumbs } from "@/shared/components/public/Breadcrumbs";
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
}: {
  article: Article;
  relatedArticles?: Article[];
  preview?: boolean;
  ads?: AdSelection[];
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
    <main className="bg-white">
      {!preview && <JsonLd data={getArticleJsonLd(article, breadcrumbs)} />}
      <ArticleViewTracker
        disabled={preview}
        id={article.id}
        initialViews={getDisplayedArticleViews(article)}
        key={article.id}
      >
        <article className={`article-detail article-${variant}`}>
          <header className="site-container py-[clamp(2rem,5vw,5rem)]">
            <Breadcrumbs items={breadcrumbs} />

            <div className="article-opening">
              <div className="reveal min-w-0" suppressHydrationWarning>
                <div className="flex flex-wrap gap-2">
                  <TagBadge label={article.category} />
                  {article.tags.slice(0, 3).map((tag) => (
                    <TagBadge key={tag} label={tag} />
                  ))}
                </div>
                <h1 className="article-headline">{article.title}</h1>
                {article.description ? (
                  <p className="mt-7 max-w-3xl text-[clamp(1rem,1.7vw,1.3rem)] leading-[1.65] text-[var(--text-muted)]">
                    {article.description}
                  </p>
                ) : null}
                <div className="mt-7 border-t border-black/15 pt-5">
                  <ArticleMetadata article={article} />
                  <ArticleShare title={article.title} />
                </div>
              </div>

              <div
                // A portrait cover at full tablet width would push the story
                // below the fold, so the stacked layout caps its width.
                className="article-cover"
                suppressHydrationWarning
              >
                <ArticleHeroMedia
                  article={article}
                  placement={
                    variant === "landscapeFeature"
                      ? "homepageFeature"
                      : "articleHero"
                  }
                  priority
                  sizes="(min-width: 1440px) 520px, (min-width: 1024px) 38vw, (min-width: 640px) 576px, 100vw"
                />
              </div>
            </div>
          </header>

          <section className="border-t border-black px-[var(--page-padding)] py-[var(--section-space)]">
            <ArticleBody
              ads={ads}
              content={article.contentJson as TiptapDocument | null}
            />
          </section>

          {ads.filter(ad=>ad.slot==="article:footer").map(ad=><div className="site-container py-8" key={ad.campaign.id}><AdUnit ad={ad} preview={preview}/></div>)}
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
