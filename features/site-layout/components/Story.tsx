import Link from "next/link";
import type { Article } from "@/features/articles/types/article";
import { ArticleCoverImage } from "@/features/articles/components/ArticleCoverImage";
import { coverFrameProps, type CoverImagePlacement } from "@/features/articles/lib/cover-placements";
import { getAuthorName } from "@/shared/seo/text";
import { formatArticleDate } from "@/features/articles/lib/article-dates";
export function StoryImage({
  article,
  placement = "storyCard",
  priority = false,
  sizes = "(min-width:1440px) 660px, (min-width:768px) 46vw, 92vw",
}: {
  article: Article;
  placement?: CoverImagePlacement;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <div {...coverFrameProps(placement)} className="editorial-image">
      <ArticleCoverImage
        priority={priority}
        coverImage={article.coverImage}
        alt={article.coverImage?.alt || article.title}
        placement={placement}
        sizes={sizes}
        fallback={
          <div className="editorial-image-fallback">
            {article.category}
            <span>Image unavailable</span>
          </div>
        }
      />
    </div>
  );
}
export function StoryCredit({ article }: { article: Article }) {
  return (
    <p className="story-credit">
      By {getAuthorName(article.author) || article.author}
      {article.publishedAt && (
        <>
          {" "}
          ·{" "}
          <time dateTime={article.publishedAt.toISOString()}>
            {formatArticleDate(article.publishedAt, "short")}
          </time>
        </>
      )}
    </p>
  );
}
export function Story({
  article,
  prominent,
  portrait,
  compact,
}: {
  article: Article;
  prominent?: boolean;
  portrait?: boolean;
  compact?: boolean;
}) {
  return (
    <article
      data-long-title={article.title.length >= 70 || undefined}
      className={`home-story ${prominent ? "story-prominent" : ""} ${compact ? "story-list" : ""}`}
    >
      <Link
        href={`/articles/${article.slug}`}
        aria-label={article.title}
        tabIndex={-1}
        aria-hidden="true"
      >
        <StoryImage
          article={article}
          placement={portrait ? "portraitRail" : "storyCard"}
        />
      </Link>
      <div className="story-copy">
        <p className="editorial-kicker">{article.category}</p>
        <h3>
          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
        </h3>
        {article.description && !compact && (
          <p className="story-deck">{article.description}</p>
        )}
        <StoryCredit article={article} />
      </div>
    </article>
  );
}
