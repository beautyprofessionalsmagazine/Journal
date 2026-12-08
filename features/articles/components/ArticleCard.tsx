import Link from "next/link";

import { ArticleCoverImage } from "@/features/articles/components/ArticleCoverImage";
import { ArticleMetadata } from "@/features/articles/components/ArticleMetadata";
import type { Article } from "@/features/articles/types/article";
import {
  coverFrameProps,
  type CoverImagePlacement,
} from "@/features/articles/lib/cover-placements";
import { cn } from "@/shared/lib/cn";

export type ArticleCardVariant = "primary" | "standard" | "compact";

type ArticleCardProps = {
  article: Article;
  headingLevel?: 2 | 3;
  compact?: boolean;
  priority?: boolean;
  variant?: ArticleCardVariant;
};

export function ArticleCard({
  article,
  headingLevel = 3,
  compact = false,
  priority = false,
  variant = compact ? "compact" : "standard",
}: ArticleCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const href = `/articles/${article.slug}`;
  const isCompact = variant === "compact";
  const isPrimary = variant === "primary";
  const imagePlacement: CoverImagePlacement = isCompact
    ? "portraitRail"
    : isPrimary
      ? "homepageFeature"
      : "storyCard";

  return (
    <article
      className={cn(
        "article-card group min-w-0 border-t border-black pt-4",
        isCompact
          ? "grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-4"
          : "flex flex-col gap-5",
        isPrimary && "md:col-span-2 xl:col-span-2",
      )}
      data-variant={variant}
      suppressHydrationWarning
    >
      <Link
        {...coverFrameProps(imagePlacement)}
        className="focus-ring relative block overflow-hidden bg-[var(--surface-alt)]"
        aria-hidden="true"
        tabIndex={-1}
        href={href}
      >
        <ArticleCoverImage
          alt={article.coverImage?.alt || article.title}
          coverImage={article.coverImage}
          fallback={
            <span className="flex h-full flex-col items-center justify-center gap-2 border border-black/10 px-3 text-center">
              <span
                aria-hidden="true"
                className="[font-family:var(--font-editorial-title)] text-[clamp(3rem,10vw,7rem)] font-normal leading-none text-black/12"
              >
                {article.category.charAt(0)}
              </span>
              <span className="editorial-kicker text-[var(--text-muted)]">
                Image forthcoming
              </span>
            </span>
          }
          placement={imagePlacement}
          priority={priority}
          sizes={
            isCompact
              ? "104px"
              : isPrimary
                ? "(min-width: 1280px) 62vw, (min-width: 768px) 66vw, 100vw"
                : "(min-width: 1280px) 29vw, (min-width: 768px) 47vw, 100vw"
          }
        />
      </Link>

      <div
        className={cn(
          "min-w-0",
          isCompact ? "flex flex-col gap-2" : "flex flex-col gap-3",
        )}
      >
        <p className="editorial-kicker text-[var(--text-muted)]">
          {article.category}
        </p>
        <Heading
          className={cn(
            "[overflow-wrap:anywhere] [font-family:var(--font-editorial-title)] font-normal tracking-[-0.025em]",
            isCompact
              ? "text-[clamp(1.2rem,4.6vw,1.55rem)] leading-[1.02]"
              : isPrimary
                ? "max-w-[20ch] text-[clamp(1.8rem,3.2vw,3rem)] leading-[0.95]"
                : "text-[clamp(1.5rem,2.2vw,1.75rem)] leading-[1.02]",
          )}
        >
          <Link
            className="focus-ring inline-flex min-h-11 items-center decoration-1 underline-offset-4 hover:underline"
            href={href}
          >
            {article.title}
          </Link>
        </Heading>
        {!isCompact && article.description ? (
          <p
            className={cn(
              "line-clamp-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)]",
              isPrimary && "text-[clamp(0.95rem,1.5vw,1.12rem)] leading-7",
            )}
          >
            {article.description}
          </p>
        ) : null}
        <ArticleMetadata article={article} compact />
      </div>
    </article>
  );
}
