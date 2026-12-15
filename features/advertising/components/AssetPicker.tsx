/* eslint-disable @next/next/no-img-element -- Native aspect ratios for validated advertising assets. */
"use client";
import {
  Check,
  ImagePlus,
  Monitor,
  PanelTop,
  Pencil,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button, Modal } from "@/shared/components/ui";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { assetName } from "../lib/asset-name";
import { adMessage } from "../lib/labels";
import {
  dimensions,
  fits,
  MAX_AD_BYTES,
  type Asset,
  type Banner,
} from "../lib/model";
export function AssetUpload({
  label,
  onAsset,
  onBusy = () => {},
  accept = "image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,.vtt",
}: {
  label: string;
  onAsset: (asset: Asset) => void;
  onBusy?: (busy: boolean) => void;
  accept?: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [uploaded, setUploaded] = useState(false);
  const [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState("");
  async function upload(file: File) {
    if (!file.size || file.size > MAX_AD_BYTES) {
      setError("Выберите непустой файл размером до 4 МБ.");
      return;
    }
    setError("");
    setUploaded(false);
    setProgress(0);
    onBusy(true);
    const form = new FormData();
    form.set("file", file);
    try {
      const asset = await new Promise<Asset>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/advertising/upload");
        xhr.timeout = 90000;
        xhr.ontimeout = () =>
          reject(
            new Error("Upload timed out. Choose the file again to retry."),
          );
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onerror = () =>
          reject(
            new Error("Upload interrupted. Choose the file again to retry."),
          );
        xhr.onload = () => {
          try {
            const body = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) resolve(body.asset);
            else reject(new Error(body.error || "Upload failed."));
          } catch {
            reject(new Error("Upload failed. Please retry."));
          }
        };
        xhr.send(form);
      });
      onAsset(asset);
      setUploaded(true);
    } catch (e) {
      setError(adMessage(e instanceof Error ? e.message : "Upload failed."));
    } finally {
      setProgress(null);
      onBusy(false);
    }
  }
  return (
    <div className="ad-asset-upload">
      <div className="ad-upload-label">
        <Button
          variant="secondary"
          size="sm"
          disabled={progress !== null}
          isLoading={progress !== null}
          loadingLabel={
            progress === 100 ? "Проверка…" : `Загрузка ${progress || 0}%`
          }
          feedback={error ? "error" : uploaded ? "success" : "idle"}
          feedbackLabel={error || "Материал загружен"}
          onClick={() => fileInput.current?.click()}
          aria-label={`Загрузить файл: ${label}`}
        >
          <Upload size={16} aria-hidden="true" /> Загрузить файл
        </Button>
        {fileName && <span>{fileName}</span>}
        <input
          ref={fileInput}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Загрузить: ${label}`}
          type="file"
          accept={accept}
          disabled={progress !== null}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setFileName(file.name);
              void upload(file);
            }
            e.target.value = "";
          }}
        />
      </div>
      {progress !== null && (
        <p role="status">
          {progress < 100 ? `Загрузка ${progress}%` : "Проверка и сохранение…"}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
export function AssetPicker({
  banner,
  index,
  value,
  assets,
  change,
  onBusy,
}: {
  banner: Banner;
  index: number;
  value: string | null;
  assets: Asset[];
  change: (asset?: Asset) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const file = assets.find((a) => a.id === value);
  const ok = fits(file, banner);
  const Icon = index === 0 ? PanelTop : index === 1 ? Monitor : Smartphone;
  const [w, h] = ok && file ? [file.width, file.height] : banner.sizes[0];
  const style = {
    aspectRatio: w + "/" + h,
    width: "min(100%, " + Math.round(w * 0.8) + "px)",
  };
  const dims = dimensions(banner);
  function choose(asset: Asset) {
    change(asset);
    setOpen(false);
  }
  return (
    <div className="kit-row">
      <span className={"kit-n " + (ok ? "ok" : file ? "err" : "")}>
        {ok ? <Check size={15} /> : file ? "!" : index + 1}
      </span>
      <div className="asset-slot">
        <div className="asset-slot-head">
          <Icon size={16} />
          <span className="label">{banner.label}</span>
          <HelpPopover title={banner.label}>
            {banner.place}. {dims}. JPG, PNG, WebP, AVIF, GIF до 4 МБ.
          </HelpPopover>
          <span
            className={"ml-auto tag " + (ok ? "ok" : file ? "err" : "need")}
          >
            {ok
              ? "Готово"
              : file
                ? file.width + "×" + file.height
                : "Обязательно"}
          </span>
        </div>
        {!file ? (
          <button
            type="button"
            id={banner.key}
            className="drop"
            style={style}
            aria-label={"Добавить: " + banner.label + ", " + dims}
            onClick={() => setOpen(true)}
          >
            <span className="drop-in">
              <ImagePlus size={15} />
              Добавить
            </span>
          </button>
        ) : (
          <div className="drop is-filled" style={style}>
            {file.kind === "static" || file.kind === "animated" ? (
              <img src={file.fallbackUrl || file.url} alt={assetName(file)} />
            ) : (
              <span>{assetName(file)}</span>
            )}
            {ok && (
              <span className="drop-ok">
                <Check size={13} />
              </span>
            )}
            <div className="drop-actions">
              <Button
                variant="icon"
                id={banner.key}
                aria-label={"Заменить: " + banner.label}
                onClick={() => setOpen(true)}
              >
                <Pencil size={14} />
              </Button>
              <Button
                variant="icon"
                aria-label={"Убрать: " + banner.label}
                onClick={() => change()}
              >
                <X size={14} />
              </Button>
            </div>
          </div>
        )}
        <div className="row wrap">
          <span className="meta mono">{dims}</span>
          <span className="where">
            <Icon size={13} />
            {banner.place}
          </span>
        </div>
        {file && !ok && (
          <span className="meta bad" role="alert">
            Нужно {dimensions(banner, " или ")}, загружено {file.width}×
            {file.height} · {file.mime}
          </span>
        )}
        <Modal
          open={open}
          title={banner.label}
          onClose={() => setOpen(false)}
          className="banner-picker"
        >
          <p>
            Нужно {dimensions(banner, " или ")} · JPG, PNG, WebP, AVIF, GIF до 4
            МБ
          </p>
          <div className="picker-grid">
            <div className="pick pick-upload">
              <AssetUpload
                label={banner.label}
                onBusy={onBusy}
                onAsset={choose}
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              />
            </div>
            {assets
              .filter((a) => ["static", "animated"].includes(a.kind))
              .map((a) => (
                <button
                  type="button"
                  className="pick"
                  disabled={!fits(a, banner)}
                  onClick={() => choose(a)}
                  key={a.id}
                >
                  <span className="pick-art">
                    <img src={a.fallbackUrl || a.url} alt="" />
                  </span>
                  <span className="label ell">{assetName(a)}</span>
                  <span className="row wrap spread">
                    <span className="meta">
                      {a.width}×{a.height}
                    </span>
                    <span className={"tag " + (fits(a, banner) ? "ok" : "")}>
                      {fits(a, banner) ? "Подходит" : "Другой размер"}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        </Modal>
      </div>
    </div>
  );
}
