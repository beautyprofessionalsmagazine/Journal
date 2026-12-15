"use client";

import Image from "next/image";
import { BookOpen, X } from "lucide-react";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/shared/components/ui/Button";
import { cn } from "@/shared/lib/cn";
import { pdfCopy, type PdfLocale } from "../lib/pdf-copy";
import { MagazineReader } from "./MagazineReader";
export { MagazineReader as PdfReader };
type PdfReaderLaunchProps = {
  coverUrl?: string;
  locale: PdfLocale;
  fileName: string;
  src: string;
  title: string;
  fileSize?: number;
  children?: ReactNode;
  className?: string;
  size?: "sm" | "default" | "lg";
  variant?: "primary" | "secondary" | "outline";
};

type PdfCoverProps = {
  locale: PdfLocale;
  coverUrl?: string;
  src: string;
  title: string;
  fileSize?: number;
  className?: string;
  eager?: boolean;
};

export function PdfCover({
  locale,
  title,
  className,
  coverUrl,
  eager = false,
}: PdfCoverProps) {
  const copy = pdfCopy[locale];
  return (
    <div
      className={cn(
        "relative min-w-0 aspect-[3/4] overflow-hidden bg-[var(--surface-alt)]",
        className,
      )}
    >
      {coverUrl ? (
        <Image
          src={coverUrl}
          alt={copy.cover(title)}
          fill
          sizes="(min-width:768px) 320px, 220px"
          priority={eager}
          style={{ objectFit: "contain" }}
        />
      ) : (
        <div className="flex h-full flex-col justify-center gap-3 p-5 text-center text-[var(--text-primary)]">
          <BookOpen className="mx-auto" aria-hidden="true" />
          <strong>{title}</strong>
          <span className="text-xs">{copy.edition}</span>
        </div>
      )}
    </div>
  );
}

export function PdfReaderLaunch({
  coverUrl,
  locale,
  fileName,
  src,
  title,
  fileSize,
  children,
  className,
  size,
  variant = "primary",
}: PdfReaderLaunchProps) {
  const copy = pdfCopy[locale];
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        className={className}
        onClick={() => setIsOpen(true)}
        size={size}
        variant={variant}
      >
        {children ?? (
          <>
            {copy.open} <BookOpen aria-hidden="true" size={15} />
          </>
        )}
      </Button>
      <ReaderDialog
        coverUrl={coverUrl}
        locale={locale}
        fileName={fileName}
        fileSize={fileSize}
        onOpenChange={setIsOpen}
        open={isOpen}
        src={src}
        title={title}
      />
    </>
  );
}

function ReaderDialog({
  coverUrl,
  locale,
  fileName,
  fileSize,
  onOpenChange,
  open,
  src,
  title,
}: {
  fileName: string;
  fileSize?: number;
  coverUrl?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  src: string;
  title: string;
  locale: PdfLocale;
}) {
  const copy = pdfCopy[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    if (open && !dialog.open) {
      document.body.style.overflow = "hidden";
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      aria-label={copy.reader(title)}
      className="pdf-reader-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-[var(--color-plum-ink)] p-0 text-white backdrop:bg-black/72"
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={() => onOpenChange(false)}
      ref={dialogRef}
    >
      {open ? (
        <div className="flex h-dvh min-h-0 flex-col">
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-white/15 bg-black px-3 sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold uppercase tracking-[0.1em] text-white/82">
                {title}
              </p>
              <p className="mt-0.5 truncate text-[0.65rem] text-white/45">
                {fileName}
              </p>
            </div>
            <Button
              aria-label={copy.close}
              size="icon"
              variant="secondaryInverse"
              onClick={() => onOpenChange(false)}
              type="button"
            >
              <X aria-hidden="true" size={18} />
            </Button>
          </div>
          <MagazineReader
            coverUrl={coverUrl}
            locale={locale}
            className="min-h-0 flex-1"
            fileName={fileName}
            fileSize={fileSize}
            isDialog
            key={src}
            src={src}
            title={title}
          />
        </div>
      ) : null}
    </dialog>
  );
}

export const pdfCoverStackStyle = {
  "--cover-stack-offset": "clamp(0.55rem, 1.5vw, 1rem)",
} as CSSProperties;
