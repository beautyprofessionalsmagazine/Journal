"use client";

import { GalleryVertical } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { chooseFeature } from "@/features/site-layout/server/feature-action";
import {
  Button,
  ConfirmDialog,
  FormField,
  Modal,
} from "@/shared/components/ui";
import {
  createDefaultCoverImageSettings,
  normalizeCoverImageData,
  type CoverImageData,
  type WideCover,
} from "../lib/cover-image-settings";
import { PANORAMA } from "../lib/cover-placements";
import { PanoramaImage } from "./PanoramaImage";
import { CoverCropImage } from "./CoverCropImage";
import { CoverImageComposer } from "./CoverImageComposer";
import { CoverImageUploader } from "./CoverImageUploader";

type Props = {
  article: {
    id: string;
    slug: string;
    title: string;
    category: string;
    coverImage: CoverImageData | null;
  };
  wideCover?: WideCover;
  selected: boolean;
  version: number;
};

export function WidePick(props: Props) {
  const [host, setHost] = useState<Element | null>(null);
  const [message, setMessage] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  const label = props.selected
    ? "Широкая секция на главной — изменить обложку или вернуть автовыбор"
    : "Широкая секция на главной — выбрать статью и обложку";
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(timeout);
  }, [message]);
  return (
    <>
      <Button
        ref={opener}
        className="wide-pick"
        variant="ghost"
        size="icon"
        aria-pressed={props.selected}
        aria-haspopup="dialog"
        aria-label={label + " · " + props.article.title}
        data-tip={label}
        onClick={(event) => {
          setMessage("");
          setHost(
            event.currentTarget.closest(".admin-workspace") ?? document.body,
          );
        }}
      >
        <GalleryVertical size={16} />
      </Button>
      <span className="article-pick-notice" role="status">
        {message}
      </span>
      {host &&
        createPortal(
          <WideCoverDialog
            {...props}
            opener={opener}
            finish={(notice) => {
              setMessage(notice ?? "");
              setHost(null);
            }}
          />,
          host,
        )}
    </>
  );
}

function WideCoverDialog({
  article,
  wideCover,
  selected,
  version,
  finish,
  opener,
}: Props & {
  finish: (notice?: string) => void;
  opener: React.RefObject<HTMLButtonElement | null>;
}) {
  const id = useId();
  const initial = wideCover ?? normalizeCoverImageData(article.coverImage);
  const [src, setSrc] = useState(initial?.src ?? "");
  const [alt, setAlt] = useState(initial?.alt || article.title);
  const [settings, setSettings] = useState(() => {
    const next = createDefaultCoverImageSettings();
    if (wideCover) {
      next.crops.homepageFeature = wideCover.crop;
      if (wideCover.artwork) next.presentation = "artwork";
    }
    return next;
  });
  const [cropOpen, setCropOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const crop = settings.cropGroups?.landscape ?? settings.crops.homepageFeature;
  const artwork = settings.presentation === "artwork";

  async function save(automatic: boolean) {
    if (busy || uploading) return;
    setBusy(true);
    setError("");
    try {
      const result = await chooseFeature({
        articleId: automatic ? null : article.id,
        version,
        // Switching the selection never rewrites a previously saved cover.
        ...(dirty && !automatic
          ? { cover: src ? { src, alt, crop, artwork } : null }
          : {}),
      });
      if (result.error) setError(result.error);
      else
        finish(
          automatic ? "Включён автовыбор статьи." : "Широкая секция сохранена.",
        );
    } catch {
      setError("Не удалось сохранить. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-row-control>
      <Modal
        open
        title="Широкая секция на главной"
        className="wide-cover-modal"
        returnFocusRef={opener}
        onClose={() => {
          if (busy) return;
          if (dirty || uploading) setDiscard(true);
          else finish();
        }}
      >
        <strong>{article.title}</strong>
        <fieldset disabled={busy}>
          <CoverImageUploader
            inline
            slug={article.slug}
            value={src}
            onChange={(value) => {
              setDirty(true);
              setError("");
              setSrc(value);
              setAlt("");
              setSettings(createDefaultCoverImageSettings());
            }}
            onUploadStateChange={(state) => {
              setUploading(state.isUploading);
              setUploadFailed(Boolean(state.error));
            }}
            onCompositionRequested={() => setCropOpen(true)}
            preview={
              <div
                className="wide-cover-preview"
                style={{ aspectRatio: PANORAMA.aspect }}
              >
                {!dirty ? (
                  <PanoramaImage
                    article={article}
                    wideCover={wideCover}
                    sizes="750px"
                  />
                ) : artwork ? (
                  <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes="750px"
                    className="object-contain"
                  />
                ) : (
                  <CoverCropImage
                    imageUrl={src}
                    alt={alt}
                    placement="panorama"
                    crop={crop}
                  />
                )}
              </div>
            }
          />
          {src && (
            <FormField id={id} label="Описание изображения" required>
              <input
                id={id}
                required
                className="input-control"
                maxLength={500}
                value={alt}
                onChange={(event) => {
                  setAlt(event.target.value);
                  setDirty(true);
                }}
              />
            </FormField>
          )}
        </fieldset>
        {!src && !uploading && !uploadFailed && (
          <p>Без отдельного изображения используется обложка статьи.</p>
        )}
        <footer className="crop-atlas-footer">
          <span role="alert">{error}</span>
          {selected && (
            <Button
              variant="secondary"
              disabled={busy || uploading || dirty}
              onClick={() => save(true)}
            >
              Вернуть автовыбор
            </Button>
          )}
          <Button
            disabled={
              busy ||
              uploading ||
              uploadFailed ||
              (selected && !dirty) ||
              (Boolean(src) && !alt.trim())
            }
            isLoading={busy}
            loadingLabel="Сохранение…"
            onClick={() => save(false)}
          >
            {selected ? "Сохранить обложку" : "Показать на главной"}
          </Button>
        </footer>
      </Modal>
      {cropOpen && (
        <CoverImageComposer
          panorama
          imageUrl={src}
          value={settings}
          onApply={(next) => {
            setSettings(next);
            setDirty(true);
          }}
          onOpenChange={setCropOpen}
        />
      )}
      <ConfirmDialog
        open={discard}
        title="Закрыть без сохранения?"
        description="Изменения обложки не будут применены."
        confirmLabel="Закрыть"
        cancelLabel="Продолжить"
        onCancel={() => setDiscard(false)}
        onConfirm={() => finish()}
      />
    </div>
  );
}
