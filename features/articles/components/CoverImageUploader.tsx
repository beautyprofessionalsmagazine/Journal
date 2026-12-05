"use client";

import { upload } from "@vercel/blob/client";
import {
  AlertCircle,
  ImagePlus,
  Crop,
  LoaderCircle,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import Image from "next/image";
import {
  type ChangeEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  compressImageToWebp,
  isSafeUploadedImageUrl,
  loadUploadedImage,
  toUploadErrorMessage,
} from "@/features/articles/lib/article-image-files";
import {
  buildCoverImagePathname,
  MAX_COVER_IMAGE_SIZE_BYTES,
  validateCoverImageFile,
} from "@/features/articles/validation/article-validation";
import { Button } from "@/shared/components/ui";

// Files above this size are re-encoded to WebP before upload to keep stored
// covers lean; smaller files upload untouched to preserve their quality.
const OPTIMIZE_ABOVE_SIZE = 8 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 3840;
// Uploads larger than this stream to Blob in parallel parts with retries.
const MULTIPART_UPLOAD_THRESHOLD = 5 * 1024 * 1024;
const MAX_COVER_IMAGE_MB = Math.round(
  MAX_COVER_IMAGE_SIZE_BYTES / (1024 * 1024),
);

export type CoverImageUploadState = {
  error: string | null;
  isUploading: boolean;
};

type CoverImageUploaderProps = {
  inline?: boolean;
  preview?: ReactNode;
  controls?: ReactNode;
  children?: ReactNode;
  slug: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onCompositionRequested?: () => void;
  onUploadStateChange: (state: CoverImageUploadState) => void;
};

export function CoverImageUploader({
  inline = false,
  preview,
  controls,
  children,
  slug,
  value,
  error,
  onChange,
  onCompositionRequested,
  onUploadStateChange,
}: CoverImageUploaderProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(value || null);
  const [fileName, setFileName] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedFileRef = useRef<File | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const uploadSequenceRef = useRef(0);

  useEffect(() => {
    return () => {
      uploadSequenceRef.current += 1;
      uploadControllerRef.current?.abort();
      revokeObjectUrl();
    };
  }, []);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    // Own the entire selection, including compression. Removal, replacement,
    // or unmount must invalidate work before an upload controller exists.
    const selectionSequence = ++uploadSequenceRef.current;
    uploadControllerRef.current?.abort();
    uploadControllerRef.current = null;
    setCanRetry(false);

    const validationError = validateCoverImageFile(file);

    if (validationError) {
      setUploadError(validationError);
      setIsUploading(false);
      onUploadStateChange({ error: validationError, isUploading: false });
      return;
    }

    if (file.size > MAX_COVER_IMAGE_SIZE_BYTES) {
      const message = `Изображение слишком большое. Выберите файл до ${MAX_COVER_IMAGE_MB} МБ.`;
      setUploadError(message);
      setIsUploading(false);
      onUploadStateChange({ error: message, isUploading: false });
      return;
    }

    let fileToUpload = file;

    if (file.size > OPTIMIZE_ABOVE_SIZE) {
      setIsUploading(true);
      onUploadStateChange({ error: null, isUploading: true });

      try {
        fileToUpload = await compressImageToWebp(file, {
          maxDimension: MAX_IMAGE_DIMENSION,
          targetSizeBytes: OPTIMIZE_ABOVE_SIZE,
        });
      } catch {
        // Optimizing is best effort: the direct-to-Blob upload can handle the
        // original, so fall back to it rather than blocking the upload.
        fileToUpload = file;
      }
    }

    if (selectionSequence !== uploadSequenceRef.current) return;

    selectedFileRef.current = fileToUpload;
    setFileName(file.name);
    setUploadError(null);
    setCanRetry(false);
    onUploadStateChange({
      error: null,
      isUploading: false,
    });
    onChange("");
    revokeObjectUrl();

    if (fileToUpload.type.startsWith("image/")) {
      const localPreviewUrl = URL.createObjectURL(fileToUpload);
      objectUrlRef.current = localPreviewUrl;
      setPreviewUrl(localPreviewUrl);
    } else {
      setPreviewUrl(null);
    }

    await uploadFile(fileToUpload, selectionSequence);
  }

  async function uploadFile(
    file: File,
    uploadSequence = ++uploadSequenceRef.current,
  ) {
    if (uploadSequence !== uploadSequenceRef.current) return;
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    setUploadError(null);
    setCanRetry(false);
    setIsUploading(true);
    onUploadStateChange({
      error: null,
      isUploading: true,
    });
    onChange("");

    try {
      const blob = await upload(buildCoverImagePathname(slug, file), file, {
        access: "public",
        handleUploadUrl: "/api/articles/cover-upload",
        contentType: file.type || undefined,
        multipart: file.size > MULTIPART_UPLOAD_THRESHOLD,
        abortSignal: controller.signal,
      });

      if (!isSafeUploadedImageUrl(blob.url)) {
        throw new Error("Загрузка вернула неверную ссылку на изображение.");
      }

      await loadUploadedImage(blob.url, controller.signal);

      if (uploadSequence !== uploadSequenceRef.current) {
        return;
      }

      revokeObjectUrl();
      setPreviewUrl(blob.url);
      onChange(blob.url);
      onUploadStateChange({
        error: null,
        isUploading: false,
      });
      onCompositionRequested?.();
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      const message = toUploadErrorMessage(
        caughtError,
        "Не удалось загрузить обложку. Повторите попытку.",
      );

      setUploadError(message);
      setCanRetry(true);
      onChange("");
      onUploadStateChange({
        error: message,
        isUploading: false,
      });
    } finally {
      if (uploadSequence === uploadSequenceRef.current) {
        setIsUploading(false);
        uploadControllerRef.current = null;
      }
    }
  }

  function retryUpload() {
    const selectedFile = selectedFileRef.current;

    if (selectedFile) {
      void uploadFile(selectedFile);
    }
  }

  function removeImage() {
    uploadSequenceRef.current += 1;
    uploadControllerRef.current?.abort();
    uploadControllerRef.current = null;
    selectedFileRef.current = null;
    setIsUploading(false);
    setPreviewUrl(null);
    setFileName("");
    setUploadError(null);
    setCanRetry(false);
    revokeObjectUrl();
    onChange("");
    onUploadStateChange({
      error: null,
      isUploading: false,
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function openFilePicker() {
    inputRef.current?.click();
  }

  function handlePreviewError() {
    if (previewUrl?.startsWith("blob:")) {
      return;
    }

    setPreviewUrl(null);
    setUploadError("Изображение недоступно. Выберите его снова.");
    setCanRetry(Boolean(selectedFileRef.current));
    onChange("");
    onUploadStateChange({
      error: "Изображение недоступно. Выберите его снова.",
      isUploading: false,
    });
  }

  function revokeObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  const helperMessage = uploadError ?? error;
  const displayPreviewUrl = previewUrl ?? (value || null);
  const hasImage = Boolean(displayPreviewUrl);

  return (
    <div className={inline ? "inline-cover-media" : "min-w-0"}>
      <input
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        aria-describedby={helperMessage ? "cover-image-error" : undefined}
        aria-invalid={Boolean(helperMessage)}
        className="sr-only"
        id="coverImageUpload"
        onChange={handleFileChange}
        ref={inputRef}
        tabIndex={-1}
        aria-label="Выберите обложку"
        type="file"
      />

      <div className="inline-cover-stage">
        {preview && value && !isUploading && !uploadError ? (
          preview
        ) : (
          <div
            className={`relative overflow-hidden border bg-[var(--olive-50)] transition ${
              helperMessage ? "border-red-700" : "border-black/15"
            }`}
          >
            {displayPreviewUrl ? (
              <div className="relative aspect-[4/3] w-full">
                {/* The untouched original, shown whole: crops are set per
                placement in the crop editor, not implied by this preview. */}
                <Image
                  alt=""
                  className="object-contain"
                  fill
                  onError={handlePreviewError}
                  sizes="(min-width: 1280px) 304px, 100vw"
                  src={displayPreviewUrl}
                  unoptimized={displayPreviewUrl.startsWith("blob:")}
                />
                {isUploading ? (
                  <div
                    aria-live="polite"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/62 text-white"
                  >
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin"
                      size={26}
                      strokeWidth={1.5}
                    />
                    <span className="text-xs font-semibold uppercase tracking-[0.1em]">
                      Загрузка
                    </span>
                  </div>
                ) : null}
              </div>
            ) : (
              <Button
                className="aspect-[4/3] h-auto w-full whitespace-normal flex-col gap-3 border-transparent px-6 normal-case tracking-normal hover:translate-y-0 hover:bg-white"
                onClick={openFilePicker}
                variant="text"
              >
                {isUploading ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                    size={28}
                    strokeWidth={1.4}
                  />
                ) : (
                  <ImagePlus aria-hidden="true" size={30} strokeWidth={1.35} />
                )}
                <span className="text-sm font-semibold uppercase">
                  {isUploading ? "Загрузка изображения" : "Добавить обложку"}
                </span>
                <span className="max-w-52 text-xs font-normal normal-case leading-5 text-black/55">
                  JPG, PNG, WebP, AVIF или GIF · до {MAX_COVER_IMAGE_MB} МБ,
                  большие изображения оптимизируются автоматически
                </span>
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="inline-cover-controls">
        {controls}
        <div className="mt-3 flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0 pt-1">
            <p className="break-words text-xs font-semibold uppercase leading-5">
              {fileName || (hasImage ? "Обложка" : "Изображение не выбрано")}
            </p>
            <p
              aria-live="polite"
              className="mt-0.5 text-xs leading-5 text-black/55"
            >
              {isUploading
                ? "Подготовка загрузки…"
                : uploadError
                  ? "Ошибка загрузки"
                  : hasImage
                    ? "Готово"
                    : "Горизонтальное изображение"}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              aria-label={hasImage ? "Заменить обложку" : "Выбрать обложку"}
              onClick={openFilePicker}
              title={hasImage ? "Заменить изображение" : "Выбрать изображение"}
              variant={inline ? "secondary" : "icon"}
            >
              <Upload aria-hidden="true" size={17} strokeWidth={1.6} />
              {inline && (hasImage ? "Заменить" : "Выбрать")}
            </Button>
            {inline && value && !isUploading && !uploadError && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onCompositionRequested}
              >
                <Crop size={16} aria-hidden="true" />
                Кадрировать
              </Button>
            )}
            {hasImage || isUploading || uploadError ? (
              <Button
                aria-label="Удалить обложку"
                onClick={removeImage}
                title="Удалить изображение"
                variant="destructive"
                size={inline ? "sm" : "icon"}
              >
                <Trash2 aria-hidden="true" size={17} strokeWidth={1.6} />
                {inline && "Удалить"}
              </Button>
            ) : null}
          </div>
        </div>

        {children}

        {!inline && value && !isUploading && !uploadError ? (
          <Button
            className="mt-4 w-full"
            onClick={onCompositionRequested}
            variant="outline"
          >
            <Crop size={16} aria-hidden="true" /> Кадрировать обложку
          </Button>
        ) : null}
      </div>
      {helperMessage ? (
        <div
          className="mt-3 flex items-start gap-2 border border-red-700/25 bg-red-50 p-3 text-xs leading-5 text-red-800"
          id="cover-image-error"
          role="alert"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            size={15}
          />
          <div className="min-w-0 flex-1">
            <p>{helperMessage}</p>
            {uploadError && canRetry ? (
              <Button
                className="mt-2 min-h-9"
                disabled={isUploading}
                isLoading={isUploading}
                loadingLabel="Повторная попытка"
                onClick={retryUpload}
                size="sm"
                variant="destructive"
              >
                <RefreshCw aria-hidden="true" size={14} />
                Повторить загрузку
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
