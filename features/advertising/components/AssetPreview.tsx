/* eslint-disable @next/next/no-img-element -- Validated advertising originals and static fallbacks. */
"use client";
import { useState } from "react";
import { FileText, Film, ImageIcon } from "lucide-react";
import type { Asset } from "../lib/model";
export function AssetPreview({
  asset,
  poster,
  compact = false,
}: {
  asset?: Asset;
  poster?: Asset;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const source =
    asset?.kind === "video"
      ? poster?.url
      : asset?.kind === "captions"
        ? undefined
        : asset?.fallbackUrl || asset?.url;
  return (
    <div className={`ad-asset-preview${compact ? " is-compact" : ""}`}>
      {source && !failed ? (
        <img
          key={source}
          src={source}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>
          {asset?.kind === "video" ? (
            <Film aria-hidden="true" size={22} />
          ) : asset?.kind === "captions" ? (
            <FileText aria-hidden="true" size={22} />
          ) : (
            <ImageIcon aria-hidden="true" size={22} />
          )}
          {!compact &&
            (failed
              ? "Предпросмотр недоступен"
              : asset?.kind === "video"
                ? "Видеоматериал"
                : asset?.kind === "captions"
                  ? "Субтитры WebVTT"
                  : "Выберите материал")}
        </span>
      )}
    </div>
  );
}
