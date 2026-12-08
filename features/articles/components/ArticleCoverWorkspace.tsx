"use client";

import {
  cloneElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  Eye,
  Home,
  LayoutGrid,
  FileText,
  UserRound,
  Share2,
  ImageOff,
} from "lucide-react";
import { Button, DeviceSwitch } from "@/shared/components/ui";
import { ArticleCoverImage } from "./ArticleCoverImage";
import { ArticleDraftPreview } from "./ArticleDraftPreview";
import { createCoverImageData } from "../lib/cover-image-settings";
import {
  coverFrameProps,
  formatPlacementSize,
  type CoverImagePlacement,
} from "../lib/cover-placements";
import type { ArticleFormValues } from "../types/article";

const placements = [
  ["homepageFeature", "Главная", Home],
  ["storyCard", "Карточка", LayoutGrid],
  ["articleHero", "Статья", FileText],
  ["portraitRail", "Портрет", UserRound],
  ["socialShare", "Соцсети", Share2],
] as const;

/** Inline Cover reference: one placement state drives the image and context preview. */
export function ArticleCoverWorkspace({
  values,
  children,
}: {
  values: ArticleFormValues;
  children: ReactElement<{ preview?: ReactNode; controls?: ReactNode }>;
}) {
  const [placement, setPlacement] =
    useState<CoverImagePlacement>("homepageFeature");
  const [width, setWidth] = useState(1440);
  const [previewOpen, setPreviewOpen] = useState(false);
  const cover = values.coverImage
    ? createCoverImageData(values.coverImage, values.coverImageAlt, {
        ...values.coverImageSettings,
        generatedImages: {},
      })
    : null;
  const stage = (
    <>
      <div className="inline-cover-image" {...coverFrameProps(placement)}>
        <ArticleCoverImage
          coverImage={cover}
          placement={placement}
          alt={values.coverImageAlt}
          sizes="(min-width: 1200px) 420px, 80vw"
          fallback={
            <span>
              <ImageOff size={28} aria-hidden="true" />
              Обложка недоступна
            </span>
          }
        />
      </div>
      <p className="inline-cover-caption">
        {formatPlacementSize(placement)}
        <span>{placements.find(([key]) => key === placement)?.[1]}</span>
      </p>
    </>
  );
  return (
    <div className="inline-cover-workspace">
      {cloneElement(children, { preview: stage, controls: <div className="inline-cover-side-tools">
      <div className="inline-cover-toolbar">
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={previewOpen}
          aria-controls="inline-cover-context"
          onClick={() => setPreviewOpen(!previewOpen)}
        >
          <Eye size={16} aria-hidden="true" />
          Предпросмотр
        </Button>
        <DeviceSwitch width={width} onChange={setWidth} />
      </div>
      <div
        className="inline-cover-placements"
        role="group"
        aria-label="Размещение обложки"
      >
        {placements.map(([key, label, Icon]) => (
          <Button
            key={key}
            variant="pill"
            size="sm"
            aria-pressed={placement === key}
            onClick={() => setPlacement(key)}
          >
            <Icon size={15} aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>
      </div> })}

      <div id="inline-cover-context" hidden={!previewOpen}>
        {previewOpen && (
          <ArticleDraftPreview
            values={values}
            embedded
            previewWidth={width}
            placement={placement}
          />
        )}
      </div>
    </div>
  );
}
