"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink, FormField } from "@/shared/components/ui";
import { AssetUpload } from "./AssetPicker";
import { AssetPreview } from "./AssetPreview";
import { editorUrl } from "../lib/dashboard";
import { assetLabels } from "../lib/labels";
import { assetName } from "../lib/asset-name";
import { renameAdAssetAction } from "../server/actions";
import { Pencil, Check } from "lucide-react";
import type { Asset, Campaign } from "../lib/model";
export function AssetLibrary({
  assets,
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
      `${assetName(a)} ${a.kind} ${assetLabels[a.kind]} ${a.mime} ${a.width}×${a.height}`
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

      {message && <p role="status">{message}</p>}
      <form method="get" noValidate className="ad-library-search">
        <input type="hidden" name="tab" value="assets" />
        <FormField id="asset-search" label="Название, тип или размер">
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
          return (
            <article className="ad-library-item" key={asset.id}>
              <AssetPreview asset={asset} interactive />
              <div className="ad-library-body">
                <AssetNameField asset={asset} />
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

function AssetNameField({ asset }: { asset: Asset }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(assetName(asset));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved,setSaved]=useState(false);
  const router = useRouter();
  return (
    <form
      className="asset-name-field"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        setSaved(false);
        try {
          const result = await renameAdAssetAction({ id: asset.id, name });
          if (result.error) setError(result.error);
          else {
            setName(result.name!);
            setSaved(true);
            setEditing(false);
            router.refresh();
          }
        } catch {
          setError("Не удалось сохранить название. Повторите попытку.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {editing ? (
        <FormField id={`asset-name-${asset.id}`} label="Название материала">
          <input
            autoFocus
            id={`asset-name-${asset.id}`}
            className="input-control"
            value={name}
            maxLength={120}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
      ) : (
        <h3>{name}</h3>
      )}
      <Button
        type={editing ? "submit" : "button"}
        variant="ghost"
        size="icon"
        disabled={busy}
        isLoading={busy}
        loadingLabel=""
        feedback={error ? "error" : saved ? "success" : "idle"}
        feedbackLabel={error || "Название сохранено"}
        aria-label={editing ? "Сохранить название" : `Переименовать: ${name}`}
        onClick={(event) => {
          if (!editing) {
            event.preventDefault();
            setSaved(false);
            setEditing(true);
          }
        }}
      >
        {editing ? <Check size={16} /> : <Pencil size={16} />}
      </Button>
      {editing && (
        <Button
          variant="text"
          size="sm"
          disabled={busy}
          onClick={() => {
            setEditing(false);
            setError("");
            setSaved(false);
            setName(assetName(asset));
          }}
        >
          Отмена
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
