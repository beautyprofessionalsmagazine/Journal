"use client";
import {
  Upload,
  Monitor,
  Smartphone,
  Image as ImageIcon,
  Video,
  Captions,
  ImageOff,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button, Select } from "@/shared/components/ui";
import { AssetPreview } from "./AssetPreview";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { assetName } from "../lib/asset-name";
import { adMessage } from "../lib/labels";
import type { Asset } from "../lib/model";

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
  const [uploaded,setUploaded] = useState(false);
  const [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState("");
  async function upload(file: File) {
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
          loadingLabel={progress === 100 ? "Проверка…" : `Загрузка ${progress || 0}%`}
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
  label,
  role,
  value,
  assets,
  onChange,
  onAsset,
  onBusy,
}: {
  label: string;
  role: "desktopAssetId" | "mobileAssetId" | "posterAssetId" | "captionAssetId";
  value: string | null;
  assets: Asset[];
  onChange: (id: string | null) => void;
  onAsset: (asset: Asset) => void;
  onBusy: (busy: boolean) => void;
}) {
  const asset = assets.find((a) => a.id === value);
  const allowed = (a: Asset) =>
    role === "captionAssetId"
      ? a.kind === "captions"
      : role === "posterAssetId"
        ? a.kind === "static"
        : role === "mobileAssetId"
          ? ["static", "animated"].includes(a.kind)
          : a.kind !== "captions";
  return (
    <div className="ad-asset-picker">
      <Select
        label={label}
        icon={
          role === "desktopAssetId" ? (
            <Monitor size={16} aria-hidden="true" />
          ) : role === "mobileAssetId" ? (
            <Smartphone size={16} aria-hidden="true" />
          ) : role === "captionAssetId" ? (
            <Captions size={16} aria-hidden="true" />
          ) : (
            <ImageIcon size={16} aria-hidden="true" />
          )
        }
        value={value || ""}
        onChange={(v) => onChange(v || null)}
        options={[
          {
            value: "",
            label: "Нет материала",
            icon: <ImageOff size={16} aria-hidden="true" />,
          },
          ...assets
            .filter((a) => allowed(a) || a.id === value)
            .map((a) => ({
              value: a.id,
              label: assetName(a),
              icon:
                a.kind === "video" ? (
                  <Video size={16} aria-hidden="true" />
                ) : a.kind === "captions" ? (
                  <Captions size={16} aria-hidden="true" />
                ) : (
                  <ImageIcon size={16} aria-hidden="true" />
                ),
            })),
        ]}
      />
      <AssetPreview key={value} asset={asset} interactive />
      <div className="ad-asset-tools"><AssetUpload
        label={label}
        onAsset={onAsset}
        onBusy={onBusy}
        accept={
          role === "captionAssetId"
            ? ".vtt"
            : role === "posterAssetId" || role === "mobileAssetId"
              ? "image/jpeg,image/png,image/webp,image/avif,image/gif"
              : undefined
        }
      />
      {asset && (
        <HelpPopover title="Параметры материала">
          {asset.mime} · {asset.width} × {asset.height} ·{" "}
          {asset.bytes.toLocaleString("ru-RU")} байт
          {asset.duration ? ` · ${asset.duration} с` : ""}
        </HelpPopover>
      )}</div>
    </div>
  );
}
