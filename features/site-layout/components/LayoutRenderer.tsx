import { sectionDefaultCopy } from "../lib/default-copy";
import { typographyStyle } from "../lib/typography";
import { EditorialHero } from "./EditorialHero";
import {
  EditorialIcon,
  iconForRoute,
} from "@/shared/components/public/EditorialIcon";
import { Fragment, type ReactNode } from "react";
import { AdUnit } from "@/features/advertising/components/AdUnit";
import type { AdSelection } from "@/features/advertising/lib/model";
import { formatArticleDate } from "@/features/articles/lib/article-dates";
import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { ArticleCoverImage } from "@/features/articles/components/ArticleCoverImage";
import {
  coverFrameProps,
  type CoverImagePlacement,
} from "@/features/articles/lib/cover-placements";
import type { Article } from "@/features/articles/types/article";
import {
  PdfCover,
  PdfReaderLaunch,
} from "@/features/lookbook/components/PdfViewer";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { getLookbookEditionPath } from "@/features/lookbook/seo/lookbook-seo";
import { SponsorsStrip } from "@/features/sponsors";
import { categoryConfigs } from "@/features/categories/data/categories";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { getAuthorName } from "@/shared/seo/text";
import { SITE } from "@/shared/seo/site";
import { resolveLayout, type ResolvedSection } from "../lib/resolve";
import {
  SECTION_REGISTRY,
  type LayoutInventory,
  type SitePageLayout,
} from "../lib/registry";

export function LayoutRenderer({
  layout,
  inventory,
  ads = [],
  nativeContent,
  editing = false,
  selected,
}: {
  ads?: AdSelection[];
  nativeContent?: ReactNode;
  editing?: boolean;
  selected?: string;
  layout: SitePageLayout;
  inventory: LayoutInventory;
}) {
  const sections = resolveLayout(layout, inventory).filter(
    (s) => editing || (s.config.enabled && s.available),
  );
  return (
    <div
      data-custom-display={
        layout.typography && layout.typography.display !== "bricolage"
          ? true
          : undefined
      }
      style={
        layout.pageKey === "home" || layout.typography
          ? typographyStyle(layout.typography)
          : undefined
      }
      className={
        layout.pageKey === "home"
          ? "editorial-home"
          : "editorial-page-composition"
      }
    >
      {layout.pageKey === "home" &&
        !sections.some((s) => s.config.type === "hero") && (
          <h1 className="sr-only">{SITE.homeTitle}</h1>
        )}
      {sections.map((s) => (
        <Fragment key={s.config.id}>
          <section
            key={s.config.id}
            id={`section-${s.config.id}`}
            className={`editorial-section surface-${s.config.appearance.surface} section-${s.config.type} variant-${s.config.variant}`}
            data-section-type={s.config.type}
            data-section-id={s.config.id}
            data-selected={selected === s.config.id}
          >
            {editing && (
              <button type="button" className="composer-preview-edit">
                Изменить:{" "}
                {s.config.name || SECTION_REGISTRY[s.config.type].label}
              </button>
            )}
            {editing && (!s.config.enabled || !s.available) ? (
              <div className="site-container composer-placeholder">
                {s.config.name || SECTION_REGISTRY[s.config.type].label} ·{" "}
                {!s.config.enabled ? "Скрыто" : "Нет подходящих материалов"}
              </div>
            ) : s.config.type === "pageContent" ? (
              nativeContent
            ) : (
              <div
                className={
                  layout.pageKey === "home"
                    ? "landing-section-inner"
                    : "site-container"
                }
              >
                <SectionContent section={s} inventory={inventory} />
              </div>
            )}
          </section>
          {ads
            .filter((ad) => ad.slot === `home:${s.config.id}`)
            .map((ad) => (
              <AdUnit key={ad.slot} ad={ad} />
            ))}
        </Fragment>
      ))}
    </div>
  );
}
function SectionContent({
  section: s,
  inventory,
}: {
  section: ResolvedSection;
  inventory: LayoutInventory;
}) {
  const { config: c, articles, issue } = s;
  const copy = sectionDefaultCopy(c, inventory);
  const isLatestIssue = issue?.id === inventory.issues[0]?.id;
  const issueHref = issue
    ? isLatestIssue
      ? "/current-issue"
      : getLookbookEditionPath(issue)
    : "/articles";
  const type = SECTION_REGISTRY[c.type].component;
  const heading = (fallback: string, href?: string, compact = false) => (
    <div
      className={compact ? "information-heading" : "editorial-section-heading"}
    >
      <div>
        {copy.eyebrow && <p className="editorial-kicker">{copy.eyebrow}</p>}
        {compact ? (
          <h2>{copy.title || fallback}</h2>
        ) : (
          <h2>{copy.title || fallback}</h2>
        )}
        {copy.description && <p>{copy.description}</p>}
      </div>
      {href && (
        <TextLink href={copy.ctaHref || href}>
          {copy.ctaLabel || "All stories"}
        </TextLink>
      )}
    </div>
  );
  const customCta =
    copy.ctaHref && copy.ctaLabel ? (
      <ButtonLink href={copy.ctaHref} variant="secondary">
        {copy.ctaLabel}
      </ButtonLink>
    ) : null;
  if (type === "hero") return <EditorialHero copy={copy} />;
  if (type === "coverInterview") {
    const a = articles[0];
    if (c.variant === "lead") {
      const supporting = articles.slice(1);
      const midpoint = Math.ceil(supporting.length / 2);
      return (
        <div className="velvet-perspectives">
          {heading("People & Perspectives", "/articles")}
          <div
            className={`perspectives-columns ${supporting.length ? "" : "perspectives-single"}`}
          >
            {supporting.length > 0 && (
              <div className="perspectives-rail perspectives-left">
                <p className="perspectives-rail-label">More perspectives</p>
                {supporting.slice(0, midpoint).map((article) => (
                  <Story key={article.id} article={article} />
                ))}
              </div>
            )}
            <div className="perspectives-center">
              <Story article={a} prominent />
            </div>
            {supporting.length > midpoint && (
              <div className="perspectives-rail perspectives-right">
                <p className="perspectives-rail-label">
                  The conversation continues
                </p>
                {supporting.slice(midpoint).map((article) => (
                  <Story key={article.id} article={article} />
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
    return (
      <div className={`feature-spread feature-${c.variant}`}>
        <StoryImage
          article={a}
          placement={
            c.variant === "portrait" ? "articleHero" : "homepageFeature"
          }
        />
        <div className="feature-copy">
          <p className="editorial-kicker">
            {copy.eyebrow || "Editorial feature"}
          </p>
          {copy.title && <p className="feature-label">{copy.title}</p>}
          <h2>
            <Link href={`/articles/${a.slug}`}>{a.title}</Link>
          </h2>
          <p>{copy.description || a.description}</p>
          <StoryCredit article={a} />
          <TextLink
            className="editorial-text-link"
            href={`/articles/${a.slug}`}
          >
            <EditorialIcon name="book" size={18} /> Read the story
          </TextLink>
          {customCta}
        </div>
      </div>
    );
  }
  if (type === "featureIssue")
    return (
      <>
        {heading("From the magazine")}
        <div
          className={`velvet-issue ${issue ? "with-issue" : "without-issue"}`}
        >
          {issue && (
            <>
              <div className="velvet-issue-cover">
                <PdfCover
                  locale="en"
                  coverUrl={issue.coverUrl}
                  src={issue.fileUrl}
                  fileSize={issue.fileSize}
                  title={getLookbookIssueLabel(issue)}
                />
              </div>
              <div className="velvet-issue-copy">
                <p className="editorial-kicker">
                  {getLookbookIssueLabel(issue)}
                </p>
                <h3>Beauty, in print.</h3>
                <p>Explore the magazine’s editions and selected stories.</p>
                <PdfReaderLaunch
                  locale="en"
                  fileName={issue.fileName}
                  src={issue.fileUrl}
                  title={getLookbookIssueLabel(issue)}
                  fileSize={issue.fileSize}
                >
                  Read the issue
                </PdfReaderLaunch>
                <TextLink href={issueHref}>Discover the issue</TextLink>
              </div>
            </>
          )}
          {articles[0] && (
            <div className="velvet-issue-story">
              <Story article={articles[0]} />
            </div>
          )}
        </div>
        {customCta}
      </>
    );
  if (type === "latestStories" || type === "interviews")
    return (
      <>
        {heading(
          type === "interviews" ? "In conversation" : "Latest stories",
          type === "interviews" ? "/articles?tag=Interview" : "/articles",
          type === "interviews" && c.variant === "list",
        )}
        <div
          className={`home-stories stories-${c.variant} stories-count-${Math.min(articles.length, 3)}`}
          data-story-count={articles.length}
          style={
            {
              "--supporting-stories": Math.max(1, articles.length - 1),
            } as CSSProperties
          }
        >
          {articles.map((a, i) => (
            <Story
              article={a}
              key={a.id}
              portrait={type === "interviews" && c.variant === "portraits"}
              prominent={
                type === "latestStories" && i === 0 && c.variant === "editorial"
              }
              compact={c.variant === "list"}
            />
          ))}
        </div>
      </>
    );
  if (type === "aboutMagazine")
    return (
      <div className="velvet-introduction">
        <div>
          <p className="editorial-kicker">{copy.eyebrow}</p>
          <h2>
            {copy.title === "Beauty is the spark of life." ? (
              <>
                Beauty is the <em>spark</em> of life.
              </>
            ) : (
              copy.title
            )}
          </h2>
        </div>
        <div className="velvet-introduction-copy">
          <p>{copy.description}</p>
          <TextLink href={copy.ctaHref || "/about"}>{copy.ctaLabel}</TextLink>
        </div>
        <div className="velvet-cut" aria-hidden="true" />
      </div>
    );
  if (type === "advertiseCTA")
    return (
      <div className="conversion-band">
        <EditorialIcon
          name="advertise"
          size={72}
          className="information-symbol"
        />
        <div>
          <p className="editorial-kicker">{copy.eyebrow || "Advertising"}</p>
          <h2>
            {copy.title || "Reach readers through a considered placement."}
          </h2>
          <p>
            {copy.description ||
              "Explore the available advertising formats and send a campaign brief. Editorial submissions are reviewed separately through our contact page."}
          </p>
        </div>
        <div className="conversion-action">
          <ButtonLink
            href={copy.ctaHref || "/advertise"}
            variant="primaryInverse"
          >
            <EditorialIcon name="advertise" size={20} />
            {copy.ctaLabel || "Advertising formats"}
          </ButtonLink>
        </div>
      </div>
    );
  if (type === "partners")
    return (
      <>
        {heading("Our partners", undefined, true)}
        <SponsorsStrip />
        {customCta}
      </>
    );
  if (type === "professionalTopics")
    return (
      <div className="editorial-desks">
        {heading("Explore the editorial desks", undefined, true)}
        <div className="desk-gallery">
          {categoryConfigs
            .filter((category) =>
              inventory.articles.some((a) => a.category === category.name),
            )
            .map((category) => {
              const count = inventory.articles.filter(
                (a) => a.category === category.name,
              ).length;
              const art =
                (
                  {
                    Fashion: "fashion",
                    Beauty: "beauty",
                    Culture: "culture",
                    Living: "living",
                  } as Record<string, string>
                )[category.name] || "craft";
              return (
                <Link
                  href={category.href}
                  key={category.slug}
                  className="desk-link"
                >
                  <span className="desk-art">
                    <Image
                      src={`/images/velvet/${art}.webp`}
                      alt=""
                      fill
                      sizes="(max-width: 760px) 45vw, 20vw"
                    />
                  </span>
                  <span className="desk-caption">
                    <span>
                      <EditorialIcon
                        name={iconForRoute(category.href)}
                        size={22}
                      />
                      {category.name}
                    </span>
                    <span>
                      {count} {count === 1 ? "story" : "stories"}
                    </span>
                  </span>
                </Link>
              );
            })}
        </div>
        {customCta}
      </div>
    );
  if (type === "distribution")
    return (
      <div className="conversion-band">
        <EditorialIcon name="print" size={72} className="information-symbol" />
        <div>
          <p className="editorial-kicker">
            {copy.eyebrow || "The printed magazine"}
          </p>
          <h2>
            {copy.title ||
              (inventory.distributionCount
                ? "Find a copy of the magazine."
                : "Bring the magazine to your studio.")}
          </h2>
          <p>
            {copy.description ||
              (inventory.distributionCount
                ? `${inventory.distributionCount} approved pickup locations are listed in the directory.`
                : "No pickup locations are listed yet. Salons, schools and clinics can request printed copies; requests are reviewed by the magazine.")}
          </p>
        </div>
        <ButtonLink
          href={
            copy.ctaHref ||
            (inventory.distributionCount ? "/where-to-find" : "/subscribe")
          }
        >
          <EditorialIcon
            name={inventory.distributionCount ? "pin" : "print"}
            size={20}
          />
          {copy.ctaLabel ||
            (inventory.distributionCount
              ? "Find a copy"
              : "Request printed copies")}
        </ButtonLink>
      </div>
    );
  return null;
}
function StoryImage({
  article,
  placement = "storyCard",
  priority = false,
}: {
  article: Article;
  placement?: CoverImagePlacement;
  priority?: boolean;
}) {
  return (
    <div {...coverFrameProps(placement)} className="editorial-image">
      <ArticleCoverImage
        priority={priority}
        coverImage={article.coverImage}
        alt={article.coverImage?.alt || article.title}
        placement={placement}
        sizes="(min-width:1440px) 660px, (min-width:768px) 46vw, 92vw"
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
function StoryCredit({ article }: { article: Article }) {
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
function Story({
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
