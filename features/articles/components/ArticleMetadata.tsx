import type { Article } from "@/features/articles/types/article";
import { ArticleViewCount } from "@/features/articles/components/ArticleViews";
import { getDisplayedArticleViews } from "@/features/articles/lib/article-views";
import { getArticleDates, formatArticleDate } from "@/features/articles/lib/article-dates";
import { SITE } from "@/shared/seo/site";
import { getAuthorName } from "@/shared/seo/text";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";

type ArticleMetadataProps = {
  article: Article;
  includeCredits?: boolean;
  compact?: boolean;
};

export function ArticleMetadata({
  article,
  includeCredits = false,
  compact = false,
}: ArticleMetadataProps) {
  const authorName = getAuthorName(article.author) || article.author;
  const dates = getArticleDates(article);

  const details = (
    <div className={`flex flex-col gap-1 [font-family:var(--font-editorial-body-sans)] text-xs leading-6 text-[var(--text-muted)] sm:flex-row sm:flex-wrap sm:gap-x-4${includeCredits ? " flex-1 basis-56" : ""}`}>
      <span>
        By {authorName}
        {!compact ? ` | ISSN ${SITE.issn}` : ""}
      </span>
      <span>
        Published{" "}
        <time dateTime={dates.published.toISOString()}>
          {formatArticleDate(dates.published)}
        </time>
      </span>
    </div>
  );

  if (!includeCredits) return details;

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      {details}
      <span className="article-public-views ml-auto inline-flex items-center gap-2 [font-family:var(--font-editorial-body-sans)] text-[15px] font-medium leading-6 text-[var(--text-primary)]">
        <EditorialIcon name="views" size={20} />
        <ArticleViewCount initialViews={getDisplayedArticleViews(article)} />
      </span>
    </div>
  );
}
