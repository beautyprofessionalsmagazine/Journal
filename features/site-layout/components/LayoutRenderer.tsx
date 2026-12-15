import { homeAdSlot } from "../lib/home-ad-slots";
import { sectionDefaultCopy } from "../lib/default-copy";
import { typographyStyle } from "../lib/typography";
import { FittedSectionTitle } from "./FittedSectionTitle";
import { InformationScene } from "./InformationScene";
import { ScrollProgressSeal } from "./ScrollProgressSeal";
import { CameraScene } from "./CameraScene";
import { EditorialHero } from "./EditorialHero";
import {
  EditorialIcon,
  iconForRoute,
} from "@/shared/components/public/EditorialIcon";
import { Fragment, type ReactNode } from "react";
import { AdUnit } from "@/features/advertising/components/AdUnit";
import type { AdSelection } from "@/features/advertising/lib/model";
import { hasSavedCrop, normalizeCoverImageSettings } from "@/features/articles/lib/cover-image-settings";
import { Story, StoryImage, StoryCredit } from "./Story";
import { MoreStories } from "./MoreStories";
import { PartnerFolio } from "./PartnerFolio";
import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import {
  PdfCover,
  PdfReaderLaunch,
} from "@/features/lookbook/components/PdfViewer";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { getLookbookEditionPath } from "@/features/lookbook/seo/lookbook-seo";
import { categoryConfigs } from "@/features/categories/data/categories";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";
import { resolveLayout, type ResolvedSection } from "../lib/resolve";
import {
  SECTION_REGISTRY,
  type LayoutInventory,
  type SitePageLayout,
} from "../lib/registry";

const SECTION_TITLES: Record<string, string> = {
  coverInterview: "Featured stories",
  interviews: "In conversation",
  featureIssue: "From the Magazine",
  latestStories: "Latest stories",
};

export function LayoutRenderer({
  layout,
  inventory,
  ads = [],
  nativeContent,
  editing = false,
  preview = false,
  selected,
}: {
  ads?: AdSelection[];
  nativeContent?: ReactNode;
  editing?: boolean;
  preview?: boolean;
  selected?: string;
  layout: SitePageLayout;
  inventory: LayoutInventory;
}) {
  const sections = resolveLayout(layout, inventory).filter(
    (s) => editing || (s.config.enabled && s.available &&
      (s.config.type !== "adPlacement" || preview || ads.some(ad=>ad.slot===homeAdSlot(s.config)))),
  );
  const latest = layout.pageKey === "home" && !editing && !preview && sections.find(s => s.config.type === "latestStories");
  const paired = (i: number) =>
    !editing &&
    !preview &&
    layout.pageKey === "home" &&
    sections[i]?.config.type === "hero" &&
    sections[i].config.variant === "compact" &&
    sections[i + 1]?.config.type === "aboutMagazine" &&
    sections[i + 1].config.variant === "columns" &&
    !ads.some((ad) => ad.slot === `home:${sections[i].config.id}`);
  const renderSection = (s: ResolvedSection, pairedOpening = false) => {
    const placement =
      s.config.variant === "withAd" || s.config.type === "adPlacement";
    const ad = ads.find((item) => item.slot === homeAdSlot(s.config));
    if (s.config.type === "adPlacement" && !ad && !preview && !editing)
      return null;
    const unit = ad ? (
      <AdUnit ad={ad} preview={preview} />
    ) : preview && placement ? (
      <div className="ad-slot-placeholder">
        Рекламное место · нет подходящей кампании
      </div>
    ) : null;
    return (
      <Fragment key={s.config.id}>
        <section
          key={s.config.id}
          id={`section-${s.config.id}`}
          className={`editorial-section surface-${s.config.appearance.surface} section-${s.config.type} variant-${s.config.variant}`}
          tabIndex={latest === s ? -1 : undefined}
          data-section-type={s.config.type}
          data-section-id={s.config.id}
          data-selected={selected === s.config.id}
        >
          {editing && (
            <button type="button" className="composer-preview-edit">
              Изменить: {s.config.name || SECTION_REGISTRY[s.config.type].label}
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
              <SectionContent
                ad={unit}
                section={s}
                inventory={inventory}
                displayFont={layout.typography?.display}
              />
            </div>
          )}
        </section>
        {!pairedOpening && !placement && unit}
      </Fragment>
    );
  };
  const more = (
    <MoreStories
      excludedIds={sections.flatMap((section) =>
        section.articles.map((article) => article.id),
      )}
    />
  );
  const composed: ReactNode[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (paired(i)) {
      const about = sections[++i];
      const after = ads.find(ad => ad.slot === homeAdSlot(about.config));
      composed.push(
        <Fragment key={s.config.id}>
          <CameraScene>
            {renderSection(s, true)}
            {renderSection(about, true)}
          </CameraScene>
          {after && <AdUnit ad={after} />}
        </Fragment>,
      );
      continue;
    }
    if (layout.pageKey === "home" && s.config.type === "partners") {
      const printed = sections[i + 1],
        advertising = sections[i + 2];
      if (
        !editing &&
        !preview &&
        s.config.variant === "logos" &&
        printed?.config.type === "distribution" &&
        printed.config.variant === "status" &&
        advertising?.config.type === "advertiseCTA" &&
        advertising.config.variant === "band" &&
        ![s, printed, advertising].some((section) =>
          ads.some((ad) => ad.slot === `home:${section.config.id}`),
        )
      ) {
        const feature =
          sections[i - 1]?.config.type === "featureIssue"
            ? composed.pop()
            : null;
        composed.push(
          <InformationScene
            key={s.config.id}
            introduction={
              <>
                {feature}
                {more}
              </>
            }
            partners={renderSection(s)}
            print={renderSection(printed)}
            advertising={renderSection(advertising)}
          />,
        );
        i += 2;
        continue;
      }
      composed.push(<Fragment key="additional-stories">{more}</Fragment>);
    }
    composed.push(renderSection(s));
  }
  return (
    <div
      data-custom-story-fonts={layout.typography ? true : undefined}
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
      {composed}
      {latest && <ScrollProgressSeal targetId={`section-${latest.config.id}`} />}
    </div>
  );
}
function SectionContent({
  ad,
  section: s,
  inventory,
  displayFont,
}: {
  section: ResolvedSection;
  ad: ReactNode;
  displayFont?: string;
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
        <FittedSectionTitle title={copy.title || fallback} font={displayFont} />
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
  if (type === "adPlacement") return ad;
  if (c.variant === "withAd")
    return (
      <>
        {heading(copy.title || SECTION_TITLES[type] || "Stories")}
        <div className="integrated-stories">
          {articles.map((article, i) => (
            <Fragment key={article.id}>
              <Story article={article} />
              {i === Math.min(1, articles.length - 1) && ad}
            </Fragment>
          ))}
          {type === "featureIssue" && issue && (
            <TextLink href={issueHref}>{getLookbookIssueLabel(issue)}</TextLink>
          )}
          {!articles.length && ad}
        </div>
      </>
    );
  if (type === "hero") return <EditorialHero copy={copy} variant={c.variant} />;
  if (type === "coverInterview") {
    const a = articles[0];
    if (c.variant === "lead") {
      const supporting = articles.slice(1);
      const midpoint = Math.ceil(supporting.length / 2);
      return (
        <div className="velvet-perspectives">
          <h2 className="sr-only">Featured stories</h2>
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
          <p className="story-deck">{copy.description || a.description}</p>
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
  if (type === "featureIssue" && c.variant === "split" && articles[0]) {
    const story = articles[0];
    return <>
      {heading("From the Magazine")}
      <article className="magazine-panorama">
        <Link href={`/articles/${story.slug}`} aria-label={story.title}>
          <div className="panorama-frame">
            {story.coverImage && !hasSavedCrop(normalizeCoverImageSettings(story.coverImage.settings).crops.homepageFeature) ?
              <Image src={story.coverImage.src} alt={story.coverImage.alt || story.title} fill sizes="100vw" className="panorama-original" /> :
              <StoryImage article={story} placement="homepageFeature" sizes="100vw" />}
          </div>
          <div className="panorama-copy">
            <p className="panorama-category">{story.category}<span aria-hidden="true">↗</span></p>
            <h3>{story.title}</h3>
            {story.description && <p className="panorama-deck">{story.description}</p>}
            <StoryCredit article={story} />
          </div>
        </Link>
      </article>
      {issue && <div className="panorama-edition"><TextLink href={issueHref}>{getLookbookIssueLabel(issue)}</TextLink></div>}
      {customCta}
    </>;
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
                <PdfReaderLaunch coverUrl={issue.coverUrl}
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
                i === 0 &&
                ((type === "latestStories" && c.variant === "editorial") ||
                  (type === "interviews" && c.variant === "list"))
              }
              compact={c.variant === "list" && !(type === "interviews" && i === 0)}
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
  if (type === "advertiseCTA" && c.variant === "band")
    return (
      <div className="advertising-hero">
        <p className="editorial-kicker">{copy.eyebrow}</p>
        <h2>
          {copy.title === "Let’s create something together." ? (
            <>
              <span>Let’s create something</span> <em>together.</em>
            </>
          ) : (
            <span>{copy.title}</span>
          )}
        </h2>
        <div>
          <p>
            {c.copy.description ||
              "Explore the available advertising formats and send a campaign brief."}
          </p>
          <TextLink href={copy.ctaHref || "/advertise"}>
            {copy.ctaLabel}
          </TextLink>
          <p className="submission-note">
            Editorial submissions are reviewed separately through our{" "}
            <TextLink href="/contacts">contact page</TextLink>.
          </p>
        </div>
      </div>
    );
  if (type === "advertiseCTA") return (
    <div className="personal-letter">
      <span className="letter-stamp" aria-hidden="true"><Image src="/images/velvet/logo.svg" alt="" width={36} height={24} /></span>
      <p className="editorial-kicker">{copy.eyebrow || "Advertising"}</p>
      <h2>{copy.title || "Let’s create something together."}</h2>
      <p className="letter-description">{c.copy.description || "Explore the available advertising formats and send a campaign brief."}</p>
      <ButtonLink href={copy.ctaHref || "/advertise"}>{copy.ctaLabel || "Advertising formats"}<EditorialIcon name="link" size={20} /></ButtonLink>
      <p className="letter-note">Editorial submissions are reviewed separately through our <TextLink href="/contacts">contact page</TextLink>.</p>
    </div>
  );
  if (type === "partners")
    return (
      <>
        {heading("Our partners", undefined, true)}
        <PartnerFolio />
        {customCta}
      </>
    );
  if (type === "professionalTopics")
    return (
      <div className="editorial-desks">
        {heading("Explore the editorial desks", undefined, true)}
        <div className="desk-gallery">
          {categoryConfigs
            // This composition has exactly four commissioned illustrations.
            // Publishing a new category must not add a tile to this gallery.
            .filter((category) =>
              ["Fashion", "Beauty", "Culture", "Living"].includes(category.name),
            )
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
                    {c.variant === "index" ? (
                      // eslint-disable-next-line @next/next/no-img-element -- pre-encoded 4:5 crops
                      <img
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={752}
                        height={941}
                        sizes="(max-width: 760px) 50vw, 25vw"
                        srcSet={[192, 256, 384, 512, 752]
                          .map((w) => `/images/velvet/${art}-${w}.webp ${w}w`)
                          .join(", ")}
                        src={`/images/velvet/${art}-384.webp`}
                      />
                    ) : (
                      <Image
                        src={`/images/velvet/${art}.webp`}
                        alt=""
                        fill
                        quality={90}
                        sizes={c.variant === "deskRows"
                          ? "(max-width: 760px) 90px, 180px"
                          : c.variant === "deskPairs"
                            ? "45vw"
                            : "(max-width: 760px) 60vw, 30vw"}
                      />
                    )}
                  </span>
                  {c.variant === "index" ? (
                    <div className="desk-legend">
                      <h3>{category.name}</h3>
                      <span>{count} {count === 1 ? "story" : "stories"}</span>
                    </div>
                  ) : <span className="desk-caption">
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
                  </span>}
                </Link>
              );
            })}
        </div>
        {customCta}
      </div>
    );
  if (type === "distribution" && c.variant === "status") {
    const covers = inventory.issues
      .filter((issue) => issue.coverUrl)
      .slice(0, 2);
    return (
      <div className="printed-composition" data-covers={covers.length}>
        <div className="printed-left">
          <p className="editorial-kicker">{copy.eyebrow}</p>
          <h2>
            {c.copy.title || (
              <>
                From our pages <em>to your space.</em>
              </>
            )}
          </h2>
        </div>
        <div className="printed-objects">
          {covers.length
            ? covers.map((issue) => (
                <Image
                  key={issue.id}
                  alt={getLookbookIssueLabel(issue)}
                  src={issue.coverUrl!}
                  width={320}
                  height={440}
                  sizes="(max-width:760px) 42vw, 22vw"
                />
              ))
            : ["fashion", "portrait"].map((art) => (
                <div
                  className="printed-illustration"
                  key={art}
                  aria-hidden="true"
                >
                  <Image
                    src="/images/velvet/wordmark-long.webp"
                    alt=""
                    width={240}
                    height={65}
                  />
                  <Image
                    src={`/images/velvet/${art}.webp`}
                    alt=""
                    width={205}
                    height={290}
                  />
                </div>
              ))}
        </div>
        <div className="printed-right">
          <p>
            {c.copy.description ||
              "Salons, schools and clinics can request printed copies. Each request is reviewed by the magazine."}
          </p>
          <TextLink href={c.copy.ctaHref || "/subscribe"}>
            {c.copy.ctaLabel || "Request printed copies"}
          </TextLink>
          <p className="print-availability">
            {inventory.distributionCount
              ? `${inventory.distributionCount} approved pickup locations are listed.`
              : "No pickup locations are listed yet."}
          </p>
        </div>
      </div>
    );
  }
  if (type === "distribution") return (
    <div className="print-spread">
      <div className="print-spread-copy">
        <p className="editorial-kicker">{copy.eyebrow || "The printed magazine"}</p>
        <h2>{c.copy.title || <>From our pages <em>to your space.</em></>}</h2>
        <p>{c.copy.description || "Salons, schools and clinics can request printed copies. Each request is reviewed by the magazine."}</p>
        <TextLink href={copy.ctaHref || "/subscribe"}>{copy.ctaLabel || "Request printed copies"}<EditorialIcon name="link" size={20} /></TextLink>
        <p className="print-availability">{inventory.distributionCount ? `${inventory.distributionCount} approved pickup locations are listed.` : "No pickup locations are listed yet."}</p>
      </div>
      <div className="print-spread-art" aria-hidden="true">
        <div className="print-spread-folio"><span>Velvet</span><span>In print</span></div>
        {[0, 1].map((index) => <div className="print-object" key={index}>
          <Image src="/images/velvet/wordmark-long.webp" alt="" width={240} height={65} className="print-object-logo" />
          <Image src={inventory.issues[index]?.coverUrl || `/images/velvet/${index ? "portrait" : "fashion"}.webp`} alt="" width={205} height={290} className="print-object-art" />
        </div>)}
      </div>
    </div>
  );
  return null;
}
