import { SITE } from "@/shared/seo/site";
import { getAuthorName } from "@/shared/seo/text";
import { ArticleHeroMedia } from "./ArticleHeroMedia";
import { ArticleMetadata } from "./ArticleMetadata";
import { ArticleShare } from "./ArticleShare";
import { TagBadge } from "./TagBadge";
import { getArticleLayout } from "../lib/article-layout";
import type { Article } from "../types/article";
import { Breadcrumbs } from "@/shared/components/public/Breadcrumbs";
import type { BreadcrumbItem } from "@/shared/seo/json-ld";

/** Shared by the public article, authenticated preview and unsaved form preview. */
export function ArticleOpening({
  article,
  breadcrumbs,
  preview = false,
}: {
  article: Article;
  breadcrumbs?: BreadcrumbItem[];
  preview?: boolean;
}) {
  const variant = getArticleLayout(article);
  return (
    <header className="site-container article-opening-header">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="article-opening" data-layout={variant}>
        <div className="article-opening-copy">
          <div className="article-topics">
            <TagBadge label={article.category} />
            {article.tags.slice(0, 3).map((tag) => (
              <TagBadge key={tag} label={tag} />
            ))}
          </div>
          <h1 className="article-headline">{article.title}</h1>
          {article.description && (
            <p className="article-standfirst">{article.description}</p>
          )}
          <div className="article-credits">
            {preview && !article.publishedAt ? (
              <p>
                By {getAuthorName(article.author) || article.author} | ISSN{" "}
                {SITE.issn} · Publication date not selected
              </p>
            ) : (
              <ArticleMetadata article={article} includeCredits />
            )}
            <ArticleShare title={article.title} disabled={preview} />
          </div>
        </div>
        <div className="article-cover">
          <ArticleHeroMedia
            article={article}
            placement={
              variant === "landscapeFeature" ? "homepageFeature" : "articleHero"
            }
            priority={!preview}
            sizes="(min-width:1920px) 1320px, (min-width:1024px) 70vw, 100vw"
          />
        </div>
      </div>
    </header>
  );
}
