"use client";
import { useState } from "react";
import { Crop, ImagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Button,
  Modal,
  FormField,
  ConfirmDialog,
} from "@/shared/components/ui";
import { CoverImageUploader } from "./CoverImageUploader";
import { CoverImageComposer } from "./CoverImageComposer";
import {
  normalizeCoverImageData,
  normalizeCoverImageSettings,
  type CoverImageData,
} from "../lib/cover-image-settings";
import { updateArticleCover } from "../server/article-cover-actions";
export function ArticleCoverActions({
  article,
}: {
  article: {
    id: string;
    slug: string;
    title: string;
    updatedAt: Date;
    coverImage: CoverImageData | null;
  };
}) {
  const original = normalizeCoverImageData(article.coverImage),
    router = useRouter();
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false),
    [crop, setCrop] = useState(false),
    [discard, setDiscard] = useState(false),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  const [src, setSrc] = useState(original?.src || ""),
    [alt, setAlt] = useState(original?.alt || ""),
    [settings, setSettings] = useState(() =>
      normalizeCoverImageSettings(original?.settings),
    );
  const dirty =
    src !== (original?.src || "") ||
    alt !== (original?.alt || "") ||
    JSON.stringify(settings) !==
      JSON.stringify(normalizeCoverImageSettings(original?.settings));
  function begin(withCrop = false) {
    setSrc(original?.src || "");
    setAlt(original?.alt || "");
    setSettings(normalizeCoverImageSettings(original?.settings));
    setError("");
    setSaved(false);
    setOpen(true);
    setCrop(withCrop);
  }
  function close() {
    if (busy) return;
    if (dirty || uploading) setDiscard(true);
    else setOpen(false);
  }
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Обновить фото: ${article.title}`}
        title="Обновить фото"
        feedback={saved ? "success" : "idle"}
        feedbackLabel="Обложка сохранена"
        onClick={() => begin()}
      >
        <ImagePlus size={16} />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Кадрировать: ${article.title}`}
        title="Кадрирование"
        disabled={!original?.src}
        onClick={() => begin(true)}
      >
        <Crop size={16} />
      </Button>
      <Modal
        open={open}
        onClose={close}
        title="Обложка статьи"
        className="article-cover-quick-modal"
      >
        <div className="article-cover-quick-grid">
          <CoverImageUploader
            slug={article.slug}
            value={src}
            onChange={(v) => {
              setSrc(v);
              setSettings(normalizeCoverImageSettings(null));
            }}
            onUploadStateChange={(s) => {
              setUploading(s.isUploading);
              if (s.error) setError(s.error);
            }}
          />
          <div>
            <FormField
              id={`cover-alt-${article.id}`}
              label="Описание изображения"
            >
              <input
                id={`cover-alt-${article.id}`}
                className="input-control"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                maxLength={500}
              />
            </FormField>
            <Button
              variant="lavender"
              disabled={!src || uploading}
              onClick={() => setCrop(true)}
            >
              <Crop size={16} />
              Кадрировать
            </Button>
            <p className="workspace-note">{article.title}</p>
          </div>
        </div>
        <footer className="crop-atlas-footer">
          <span role="alert">{error}</span>
          <Button
            disabled={busy || uploading || !src || !alt.trim() || !dirty}
            feedback={error ? "error" : "idle"}
            feedbackLabel={error}
            isLoading={busy}
            loadingLabel="Сохранение…"
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const result = await updateArticleCover({
                  id: article.id,
                  updatedAt: article.updatedAt.toISOString(),
                  src,
                  alt,
                  settings,
                });
                if (result.error) setError(result.error);
                else {
                  setSaved(true);
                  setOpen(false);
                  router.refresh();
                }
              } catch {
                setError("Не удалось сохранить. Повторите попытку.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Сохранить обложку
          </Button>
        </footer>
      </Modal>
      {open && crop && (
        <CoverImageComposer
          imageUrl={src}
          value={settings}
          onApply={setSettings}
          onOpenChange={setCrop}
        />
      )}
      <ConfirmDialog
        open={discard}
        title="Закрыть без сохранения?"
        description="Изменения обложки не будут применены."
        confirmLabel="Закрыть"
        cancelLabel="Продолжить"
        onCancel={() => setDiscard(false)}
        onConfirm={() => {
          setDiscard(false);
          setOpen(false);
        }}
      />
    </>
  );
}
