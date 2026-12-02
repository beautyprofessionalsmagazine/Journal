"use client";
import { Button, FormField } from "@/shared/components/ui";
import { useId } from "react";
import {
  LAYOUT_VARIANTS,
  SECTION_REGISTRY,
  type SectionConfig,
} from "../lib/registry";

export function LayoutThumbnail({
  variant,
  surface = "pearl",
}: {
  variant: string;
  surface?: string;
}) {
  const shape = LAYOUT_VARIANTS[variant]?.composition || "text";
  const cells = shape === "grid" ? [7, 37, 67] : shape === "two" ? [7, 52] : [];
  return (
    <svg
      className="composer-thumbnail"
      data-surface={surface}
      viewBox="0 0 100 60"
      aria-hidden="true"
    >
      {shape === "rail" ? (
        <>
          <rect
            className="thumbnail-image"
            x="6"
            y="12"
            width="23"
            height="30"
          />
          <rect
            className="thumbnail-image"
            x="36"
            y="12"
            width="23"
            height="30"
          />
          <rect
            className="thumbnail-image"
            x="66"
            y="12"
            width="23"
            height="30"
          />
          <path d="M6 49h23M36 49h23M66 49h23" />
        </>
      ) : shape === "staggered" ? (
        <>
          <rect
            className="thumbnail-image"
            x="7"
            y="7"
            width="25"
            height="32"
          />
          <rect
            className="thumbnail-image"
            x="38"
            y="22"
            width="25"
            height="32"
          />
          <rect
            className="thumbnail-image"
            x="69"
            y="7"
            width="25"
            height="32"
          />
        </>
      ) : shape === "alternating" ? (
        <>
          <rect
            className="thumbnail-image"
            x="7"
            y="7"
            width="36"
            height="20"
          />
          <path d="M51 12h39M51 20h30M7 41h35M7 49h30" />
          <rect
            className="thumbnail-image"
            x="55"
            y="33"
            width="36"
            height="20"
          />
        </>
      ) : cells.length ? (
        cells.map((x) => (
          <g key={x}>
            <rect
              className="thumbnail-image"
              x={x}
              y="10"
              width={shape === "two" ? 40 : 26}
              height="30"
            />
            <path d={`M${x} 46h23M${x} 52h17`} />
          </g>
        ))
      ) : shape === "list" ? (
        [9, 26, 43].map((y) => (
          <g key={y}>
            <rect
              className="thumbnail-image"
              x="8"
              y={y}
              width="18"
              height="12"
            />
            <path d={`M34 ${y + 3}h55M34 ${y + 9}h40`} />
          </g>
        ))
      ) : ["split", "portrait", "lead", "editorial"].includes(shape) ? (
        <>
          <rect
            className="thumbnail-image"
            x="7"
            y="8"
            width={shape === "portrait" ? 32 : 44}
            height="44"
          />
          <path d="M58 14h34M58 22h28M58 32h32M58 39h25" />
          {["lead", "editorial"].includes(shape) && (
            <rect
              className="thumbnail-image"
              x="58"
              y="45"
              width="32"
              height="8"
            />
          )}
        </>
      ) : (
        <>
          <path
            d={
              shape === "reading"
                ? "M28 12h44M28 22h44M28 30h44M28 38h44M28 46h44"
                : "M24 13h52M14 26h72M24 34h52"
            }
          />
          {shape === "text" && (
            <rect
              className="thumbnail-image"
              x="36"
              y="44"
              width="28"
              height="7"
            />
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
              ? "Градиент"
              : ({pearl:"Жемчуг",blush:"Румянец",plum:"Слива"}[surface])}
          </span>
        </Button>
      ))}
    </div>
  );
}
