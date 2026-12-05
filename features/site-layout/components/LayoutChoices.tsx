"use client";
import { Button, FormField } from "@/shared/components/ui";
import { useId } from "react";
import { sectionDefaultCopy } from "../lib/default-copy";
import {
  LAYOUT_VARIANTS,
  SECTION_REGISTRY,
  type SectionConfig,
} from "../lib/registry";

/** Schematic of the actual renderer, using its artwork and effective heading. */
export function LayoutThumbnail({
  variant,
  surface = "pearl",
  section,
}: {
  variant: string;
  surface?: string;
  section?: SectionConfig;
}) {
  const type = section?.type;
  const shape = LAYOUT_VARIANTS[variant]?.composition || "text";
  const title = section
    ? sectionDefaultCopy(section, {
        articles: [],
        issues: [],
        partnerCount: 0,
        distributionCount: 0,
      }).title
    : "";
  const art = (
    x: number,
    y: number,
    width: number,
    height: number,
    name = "portrait",
  ) => (
    <image
      href={`/images/velvet/${name}.webp`}
      x={x}
      y={y}
      width={width}
      height={height}
      preserveAspectRatio="xMidYMid slice"
    />
  );
  const lines = (x: number, y: number, width: number) => (
    <path d={`M${x} ${y}h${width}m-${width} 3h${width * 0.75}`} />
  );
  return (
    <svg
      className="composer-thumbnail"
      data-surface={surface}
      data-section-type={type}
      viewBox="0 0 100 60"
      aria-hidden="true"
    >
      {type === "hero" && variant === "compact" ? (
        <>
          {art(0, 0, 100, 60, "hero")}
          <text className="thumbnail-title" x="50" y="14" textAnchor="middle">
            {title || "Let’s grow the beauty together"}
          </text>
          {lines(32, 18, 36)}
        </>
      ) : (
        <>
          <text className="thumbnail-title" x="5" y="8">
            {title || LAYOUT_VARIANTS[variant]?.label}
          </text>
          {type === "professionalTopics" && ["index", "deskGallery"].includes(variant) ? (
            ["fashion", "beauty", "culture", "living"].map((name, i) => (
              <g key={name}>
                {variant === "index" ? art(i * 25, 12, 25, 31, name) : art(5 + i * 23, 16, 21, 24, name)}
                <text x={5 + i * 23} y="47">
                  {name[0].toUpperCase() + name.slice(1)}
                </text>
              </g>
            ))
          ) : type === "aboutMagazine" && variant === "columns" ? (
            <>
              {lines(5, 23, 35)}
              {lines(48, 22, 30)}
              {lines(48, 33, 26)}
              <path className="thumbnail-cut" d="M94 13h5L87 55h-5z" />
              <path
                className="thumbnail-living-line"
                d="M5 42C15 29 24 53 40 41"
              />
            </>
          ) : type === "featureIssue" && variant === "split" ? (
            <>
              {art(0, 14, 100, 29, "fashion-space")}
              {lines(28, 49, 44)}
            </>
          ) : type === "featureIssue" && variant === "issuePair" ? (
            <>
              <rect
                className="thumbnail-velvet"
                x="4"
                y="14"
                width="92"
                height="42"
              />
              {art(7, 18, 25, 34, "architecture")}
              <path
                className="thumbnail-paper-line"
                d="M37 28h24M37 33h19M37 42h16"
              />
              <rect
                className="thumbnail-cut"
                x="67"
                y="14"
                width="29"
                height="42"
              />
              {art(70, 18, 23, 17, "spark")}
              <path className="thumbnail-paper-line" d="M70 40h22M70 45h17" />
            </>
          ) : type === "partners" && variant === "logos" ? (
            [5, 37, 69].map((x) => (
              <g key={x}>
                <rect
                  className="thumbnail-image"
                  x={x}
                  y="16"
                  width="26"
                  height="14"
                />
                {lines(x, 37, 25)}
                {lines(x, 46, 20)}
              </g>
            ))
          ) : (type === "advertiseCTA" && variant === "band") || (type === "distribution" && variant === "status") ? (
            <>
              {lines(5, 27, 12)}
              {lines(25, 25, 42)}
              {lines(25, 38, 36)}
              <rect
                className={
                  type === "distribution" ? "thumbnail-cut" : "thumbnail-velvet"
                }
                x="75"
                y="27"
                width="20"
                height="12"
                rx="2"
              />
            </>
          ) : variant === "lead" ? (
            <>
              {art(28, 15, 44, 29)}
              {lines(28, 49, 42)}
              {[5, 77].map((x, i) => (
                <g key={x}>
                  {art(x, 16, 18, 13, i ? "living" : "beauty")}
                  {lines(x, 33, 18)}
                  {art(x, 42, 18, 10, "culture")}
                </g>
              ))}
            </>
          ) : type === "interviews" && variant === "list" ? (
            <>
              {art(5, 14, 45, 26)}
              {lines(57, 22, 36)}
              {lines(57, 32, 28)}
              {art(5, 45, 16, 11, "culture")}
              {lines(25, 48, 22)}
              {art(54, 45, 16, 11, "living")}
              {lines(74, 48, 21)}
            </>
          ) : shape === "grid" ||
            shape === "two" ||
            shape === "rail" ||
            shape === "staggered" ? (
            (shape === "two"
              ? [5, 52]
              : shape === "grid"
                ? [5, 28, 51, 74]
                : [5, 37, 69]
            ).map((x, i) => {
              const width = shape === "two" ? 43 : shape === "grid" ? 21 : 27;
              const y = shape === "staggered" && i === 1 ? 24 : 15;
              return (
                <g key={x}>
                  {art(
                    x,
                    y,
                    width,
                    25,
                    ["fashion", "beauty", "culture", "living"][i],
                  )}
                  {lines(x, y + 31, width)}
                </g>
              );
            })
          ) : shape === "list" ? (
            [15, 30, 45].map((y) => (
              <g key={y}>
                {art(5, y, 19, 11)}
                {lines(30, y + 3, 61)}
              </g>
            ))
          ) : shape === "alternating" ? (
            <>
              {art(5, 14, 37, 18)}
              {lines(49, 19, 43)}
              {art(57, 38, 37, 18, "living")}
              {lines(5, 43, 43)}
            </>
          ) : ["split", "portrait", "editorial"].includes(shape) ? (
            <>
              {art(5, 15, shape === "portrait" ? 31 : 44, 40)}
              {lines(56, 21, 37)}
              {lines(56, 32, 32)}
              {shape === "editorial" && art(56, 42, 37, 13, "beauty")}
            </>
          ) : (
            <>
              {lines(15, 20, 70)}
              {lines(15, 31, 70)}
              {lines(15, 42, 55)}
            </>
          )}
        </>
      )}
    </svg>
  );
}
export function LayoutChoices({
  section,
  onChange,
}: {
  section: SectionConfig;
  onChange: (variant: string) => void;
}) {
  return (
    <div
      className="composer-layout-choices"
      role="group"
      aria-label="Варианты макета"
    >
      {SECTION_REGISTRY[section.type].variants.map((variant) => (
        <Button
          key={variant}
          variant="secondary"
          className="composer-layout-choice"
          aria-pressed={variant === section.variant}
          onClick={() => onChange(variant)}
        >
          <LayoutThumbnail
            section={section}
            variant={variant}
            surface={section.appearance.surface}
          />
          <span>{LAYOUT_VARIANTS[variant].label}</span>
        </Button>
      ))}
    </div>
  );
}
export function TextField({
  label,
  value,
  onChange,
  maxLength = 180,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <FormField id={id} label={label}>
      <input
        id={id}
        className="input-control"
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </FormField>
  );
}
export function SurfaceChoices({
  section,
  onChange,
}: {
  section: SectionConfig;
  onChange: (surface: SectionConfig["appearance"]["surface"]) => void;
}) {
  const surfaces =
    section.type === "pageContent"
      ? (["pearl"] as const)
      : section.type === "hero"
        ? (["pearl", "blush", "plum", "nudeGradient"] as const)
        : (["pearl", "blush", "plum"] as const);
  return (
    <div className="composer-swatches" role="group" aria-label="Фон">
      {surfaces.map((surface) => (
        <Button
          key={surface}
          variant="secondary"
          aria-pressed={section.appearance.surface === surface}
          onClick={() => onChange(surface)}
        >
          <i data-surface={surface} />
          <span>
            {surface === "nudeGradient"
              ? "Velvet light"
              : { pearl: "Белый", blush: "Velvet 50", plum: "Velvet" }[surface]}
          </span>
        </Button>
      ))}
    </div>
  );
}
