"use client";
import { useState, type CSSProperties } from "react";
import { Button, DeviceSwitch, Modal } from "@/shared/components/ui";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { ArticleCard } from "./ArticleCard";
import { ArticleCoverImage } from "./ArticleCoverImage";
import {
  coverFrameProps,
  type CoverImagePlacement,
} from "../lib/cover-placements";
import { ArticleOpening } from "./ArticleOpening";
import { createCoverImageData } from "../lib/cover-image-settings";
import type { Article, ArticleFormValues } from "../types/article";

export function ArticleDraftPreview({
  values,
  embedded = false,
  previewWidth,
  placement = "articleHero",
}: {
  values: ArticleFormValues;
  embedded?: boolean;
  previewWidth?: number;
  placement?: CoverImagePlacement;
}) {
  const [width, setWidth] = useState(1440);
  const [expanded, setExpanded] = useState(false);
  const date = values.publishedAt ? new Date(`${values.publishedAt}Z`) : null;
  const article: Article = {
    ...values,
    id: "unsaved-preview",
    title: values.title || "Article headline",
    author: values.author || "Author",
    tags: values.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    publishedAt: date && Number.isFinite(date.getTime()) ? date : null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    views: 0,
    manualViews: 0,
    coverImage: values.coverImage
      ? createCoverImageData(values.coverImage, values.coverImageAlt, {
          ...values.coverImageSettings,
          generatedImages: {},
        })
      : null,
  };
  const effectiveWidth = previewWidth ?? width;
  const preview = () => (
    <ResponsivePreview width={effectiveWidth} height={1100}>
      <div
        className="editorial-preview article-live-preview"
        style={
          { "--article-preview-width": `${effectiveWidth}px` } as CSSProperties
        }
      >
        <article className="article-detail">
          {placement === "articleHero" ? (
            <ArticleOpening article={article} preview />
          ) : (
            <div className="article-inline-context-card">
              {placement === "socialShare" ? (
                <article>
                  <div
                    className="relative overflow-hidden"
                    {...coverFrameProps("socialShare")}
                  >
                    <ArticleCoverImage
                      coverImage={article.coverImage}
                      placement="socialShare"
                      alt={values.coverImageAlt}
                      sizes="600px"
                      fallback={<span>Обложка не выбрана</span>}
                    />
                  </div>
                  <h2>{article.title}</h2>
                  <p>{article.description}</p>
                </article>
              ) : (
                <ArticleCard
                  article={article}
                  variant={
                    placement === "portraitRail"
                      ? "compact"
                      : placement === "storyCard"
                        ? "standard"
                        : "primary"
                  }
                />
              )}
            </div>
          )}
        </article>
      </div>
    </ResponsivePreview>
  );
  if (embedded) return preview();
  return (
    <details className="article-live-disclosure">
      <summary>Обложка статьи — живой предпросмотр</summary>
      <div className="article-live-toolbar">
        <DeviceSwitch width={width} onChange={setWidth} />
        <Button variant="secondary" size="sm" onClick={() => setExpanded(true)}>
          Развернуть
        </Button>
      </div>
      {!expanded && preview()}
      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Обложка статьи"
        actions={<DeviceSwitch width={width} onChange={setWidth} />}
      >
        {preview()}
      </Modal>
    </details>
  );
}
