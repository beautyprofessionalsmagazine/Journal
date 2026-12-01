"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/components/ui";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { ArticleCoverImage } from "./ArticleCoverImage";
import { ArticleBody } from "./ArticleBody";
import { createCoverImageData } from "../lib/cover-image-settings";
import { coverFrameProps } from "../lib/cover-placements";
import { formatArticleDate } from "../lib/article-dates";
import type { ArticleFormValues } from "../types/article";
import { SITE } from "@/shared/seo/site";
import { getAuthorName } from "@/shared/seo/text";

export function ArticleDraftPreview({ values }: { values: ArticleFormValues }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [kind, setKind] = useState<"article" | "card" | "home">("article");
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const dialog = dialogRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [expanded]);
  const placement =
    kind === "article"
      ? "articleHero"
      : kind === "home"
        ? "homepageFeature"
        : "storyCard";
  const cover = values.coverImage
    ? createCoverImageData(values.coverImage, values.coverImageAlt, {
        ...values.coverImageSettings,
        generatedImages: {},
      })
    : null;
  function preview() {
    return (
      <div
        className="article-draft-surface focus-ring"
        data-device={device}
        tabIndex={0}
        role="region"
        aria-label="Scrollable draft preview"
      >
        <div className="article-draft-masthead">
          Beauty <span>Professionals Magazine</span>
        </div>
        <article className="article-draft-content">
          <p className="article-draft-category">{values.category}</p>
          <h2>{values.title || "Article headline"}</h2>
          <p>
            {values.description || "Your article description will appear here."}
          </p>
          <p className="article-draft-byline">
            {getAuthorName(values.author) || values.author || "Author"} ·{" "}
            {values.publishedAt &&
            Number.isFinite(Date.parse(values.publishedAt))
              ? formatArticleDate(`${values.publishedAt}Z`)
              : "Publication date"}
            {kind === "article" && ` · ISSN ${SITE.issn}`}
          </p>
          <div {...coverFrameProps(placement)} className="article-draft-cover">
            <ArticleCoverImage
              alt={values.coverImageAlt}
              coverImage={cover}
              placement={placement}
              sizes="800px"
              fallback={
                <span className="article-cover-empty">Cover preview</span>
              }
            />
          </div>
          {kind === "article" && <ArticleBody content={values.contentJson} />}
        </article>
      </div>
    );
  }
  function controls() {
    return (
      <>
        <div className="article-preview-controls" aria-label="Preview device">
          <Button
            size="sm"
            variant="pill"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </Button>
          <Button
            size="sm"
            variant="pill"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
          >
            Mobile
          </Button>
        </div>
        <div
          className="article-preview-controls"
          aria-label="Preview placement"
        >
          {(
            [
              ["article", "Article"],
              ["card", "Card"],
              ["home", "Homepage feature"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant="pill"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </>
    );
  }
  return (
    <section className="article-editor-preview" aria-label="Live draft preview">
      <header>
        <h2>Preview</h2>
        <Button variant="text" size="sm" onClick={() => setExpanded(true)}>
          Expand preview
        </Button>
      </header>
      {!expanded && (
        <>
          {controls()}
          <ResponsivePreview width={device === "mobile" ? 375 : 800}>
            {preview()}
          </ResponsivePreview>
        </>
      )}
      <p className="article-library-note">
        Updates as you type. Placement preview only; use the private preview to
        inspect the full article page.
      </p>
      <dialog
        ref={dialogRef}
        aria-labelledby="article-preview-title"
        className="article-preview-dialog"
        onCancel={() => setExpanded(false)}
        onClose={() => setExpanded(false)}
      >
        <header>
          <h2 id="article-preview-title">Draft preview</h2>
          <Button variant="secondary" onClick={() => setExpanded(false)}>
            Close preview
          </Button>
        </header>
        {expanded && (
          <>
            {controls()}
            <ResponsivePreview width={device === "mobile" ? 375 : 1000}>
              {preview()}
            </ResponsivePreview>
          </>
        )}
      </dialog>
    </section>
  );
}
