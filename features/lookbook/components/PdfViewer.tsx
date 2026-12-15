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
import { usePdfDocument } from "./usePdfDocument";
import { renderPage } from "./useMagazinePages";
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

// Older editions may predate the preview table. Fetch the minimum PDF
// ranges only near the viewport, then release the document and worker.
function FirstPage({
  src,
  fileSize,
  label,
}: {
  src: string;
  fileSize?: number;
  label: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const { document: pdf } = usePdfDocument(
    visible && !ready ? src : null,
    fileSize,
  );
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!pdf) return;
    let disposed = false;
    const task = renderPage(pdf, 1, 640);
    void task.promise
      .then(({ canvas }) => {
        if (disposed) return;
        canvas.className = "w-full h-full object-contain";
        ref.current?.replaceChildren(canvas);
        setReady(true);
      })
      .catch(() => {});
    return () => {
      disposed = true;
      task.cancel();
    };
  }, [pdf]);
  return (
    <span
      ref={ref}
      className="absolute inset-0 flex items-center justify-center text-center"
      role="img"
      aria-label={label}
    >
      {label}
    </span>
  );
}

export function PdfCover({
  src,
  fileSize,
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
        <FirstPage
          key={src}
          src={src}
          fileSize={fileSize}
          label={copy.edition + " · " + copy.cover(title)}
        />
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
