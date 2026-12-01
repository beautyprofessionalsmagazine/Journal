"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ButtonLink,
  FormField,
  TextLink,
} from "@/shared/components/ui";
import { AssetUpload } from "./AssetPicker";
import { AssetPreview } from "./AssetPreview";
import { editorUrl } from "../lib/dashboard";
import { assetLabels } from "../lib/labels";
import type { Asset, Campaign } from "../lib/model";
export function AssetLibrary({
  assets,
  campaigns,
  query,
  returnTo,
}: {
  assets: Asset[];
  campaigns: Campaign[];
  query: string;
  returnTo: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  const [message, setMessage] = useState("");
  const filtered = assets
    .filter((a) =>
      `${a.id} ${a.kind} ${assetLabels[a.kind]} ${a.mime} ${a.width}×${a.height}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );
  return (
    <section className="ad-panel">
      <header className="ad-section-heading">
        <h2>
          Медиатека<span>{assets.length}</span>
        </h2>
        <AssetUpload
          label="Материал в медиатеку"
          onAsset={() => {
            setMessage("Материал загружен и доступен в редакторе кампаний.");
            router.refresh();
          }}
        />
      </header>
      <p className="ad-note">
        JPG, PNG, WebP, AVIF, GIF, MP4 H.264 или WebVTT · до 4 МБ · видео до 30
        секунд. Материалы сохраняются при архивации кампании.
      </p>
      {message && <p role="status">{message}</p>}
      <form method="get" noValidate className="ad-library-search">
        <input type="hidden" name="tab" value="assets" />
        <FormField id="asset-search" label="Поиск по ID, типу или размеру">
          <input
            className="input-control"
            id="asset-search"
            type="search"
            name="assetq"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
          />
        </FormField>
        <Button type="submit" variant="secondary">
          Найти материал
        </Button>
        {(search || query) && (
          <ButtonLink variant="text" href="/admin/advertising?tab=assets">
            Очистить поиск
          </ButtonLink>
        )}
      </form>
      <div className="ad-asset-library">
        {filtered.map((asset) => {
          const used = campaigns.filter((c) =>
            [c.data, c.draft].some(
              (d) =>
                d &&
                [
                  d.desktopAssetId,
                  d.mobileAssetId,
                  d.posterAssetId,
                  d.captionAssetId,
                ].includes(asset.id),
            ),
          );
          return (
            <article className="ad-library-item" key={asset.id}>
              <AssetPreview asset={asset} />
              <div className="ad-library-body">
                <h3>
                  {asset.kind === "captions"
                    ? "Субтитры WebVTT"
                    : `${asset.width} × ${asset.height} ${asset.kind === "video" ? "видео" : "изображение"}`}
                </h3>
                <p>
                  {asset.mime} · {Math.round(asset.bytes / 1024)} КБ
                  {asset.duration ? ` · ${asset.duration} с` : ""}
                </p>
                <small>ID {asset.id.slice(-8)}</small>
                <details>
                  <summary>{used.length} кампаний используют материал</summary>
                  {used.length ? (
                    used.map((c) => (
                      <p key={c.id}>
                        <TextLink href={editorUrl(c.id, returnTo)}>
                          {(c.draft || c.data).name}
                        </TextLink>
                      </p>
                    ))
                  ) : (
                    <p>Материал пока не используется.</p>
                  )}
                  <p className="break-all">{asset.id}</p>
                  <TextLink
                    target="_blank"
                    rel="noopener noreferrer"
                    href={asset.url}
                  >
                    Открыть оригинал
                  </TextLink>
                </details>
              </div>
              <footer>
                <ButtonLink
                  size="sm"
                  variant="secondary"
                  href={`${editorUrl("new", returnTo)}&asset=${asset.id}`}
                >
                  Создать кампанию
                </ButtonLink>
              </footer>
            </article>
          );
        })}
      </div>
      {!filtered.length && (
        <div className="ad-empty">
          <h3>
            {assets.length ? "Материалы не найдены" : "Пока нет материалов"}
          </h3>
          <p>
            {assets.length
              ? "Очистите поиск или укажите тип, например video или image/png."
              : "Загрузите файл здесь или добавьте его в редакторе кампании."}
          </p>
        </div>
      )}
    </section>
  );
}
