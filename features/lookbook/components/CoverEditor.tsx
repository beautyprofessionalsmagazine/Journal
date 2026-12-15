"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/components/ui";
import { changeIssueCover } from "../server/cover-action";
import type { Lookbook } from "../types/lookbook";

async function prepareCover(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 16000000
  )
    throw new Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1800 / image.width, 2700 / image.height, 1);
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.94, 0.82, 0.65, 0.48]) {
      const result = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (result && result.size <= 900000) return result;
    }
    throw new Error();
  } finally {
    image.close();
  }
}

export function CoverEditor({
  issue,
  busy,
  setBusy,
  preview,
  saved,
}: {
  issue: Lookbook;
  busy: boolean;
  setBusy: (value: boolean) => void;
  preview: (url: string | null | undefined) => void;
  saved: (coverUrl: string, pageCount: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<Blob | null>();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const url = file ? URL.createObjectURL(file) : file;
    preview(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
      preview(undefined);
    };
  }, [file, preview]);
  async function choose(image: File) {
    setBusy(true);
    setMessage("");
    try {
      setFile(await prepareCover(image));
    } catch {
      setMessage(
        "Выберите JPG, PNG или WebP до 16 МБ. Если файл слишком большой, уменьшите изображение.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function publish() {
    if (file === undefined) return;
    setBusy(true);
    try {
      const result = await changeIssueCover(issue.id, issue.fileUrl, file);
      if (result.coverUrl) {
        saved(result.coverUrl, result.pageCount);
        setMessage("Обложка сохранена.");
        setFile(undefined);
      } else setMessage(result.error ?? "Не удалось сохранить обложку.");
    } catch {
      setMessage("Не удалось сохранить обложку.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        ref={input}
        onChange={(e) => {
          const image = e.target.files?.[0];
          if (image) void choose(image);
          e.target.value = "";
        }}
      />
      {file === undefined ? (
        <>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            Заменить обложку
          </Button>
          {issue.coverUrl && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setMessage("");
                setFile(null);
              }}
            >
              Обложка из PDF
            </Button>
          )}
        </>
      ) : (
        <>
          <Button disabled={busy} onClick={publish}>
            Сохранить обложку
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setFile(undefined);
              setMessage("");
            }}
          >
            Отменить
          </Button>
        </>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </>
  );
}
