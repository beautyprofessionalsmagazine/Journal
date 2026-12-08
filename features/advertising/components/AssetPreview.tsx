/* eslint-disable @next/next/no-img-element -- Validated advertising originals and static fallbacks. */
"use client";
import { Button } from "@/shared/components/ui";
import { useState } from "react";
import { FileText, Film, ImageIcon } from "lucide-react";
import type { Asset } from "../lib/model";
export function AssetPreview({
  asset,
  poster,
  compact = false,
  interactive = false,
}: {
  asset?: Asset;
  poster?: Asset;
  compact?: boolean;
  interactive?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [playing,setPlaying]=useState(false);
  const source =
    asset?.kind === "video"
      ? poster?.url
      : asset?.kind === "captions"
        ? undefined
        : playing ? asset?.url : asset?.fallbackUrl || asset?.url;
  return (
    <div className={`ad-asset-preview${compact ? " is-compact" : ""}`}>
      {interactive && playing && asset?.kind === "video" && !failed ? (
        <video src={asset.url} poster={poster?.url} controls playsInline autoPlay muted preload="metadata" onError={()=>setFailed(true)} />
      ) : source && !failed ? (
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
      {interactive && !failed && (asset?.kind === "animated" || asset?.kind === "video") && <Button className="asset-preview-play" variant="secondary" size="sm" onClick={()=>setPlaying(!playing)}>{playing ? "Остановить предпросмотр" : asset.kind === "video" ? "Смотреть видео" : "Включить анимацию"}</Button>}
    </div>
  );
}
