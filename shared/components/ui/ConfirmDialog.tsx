"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useId, type ReactNode } from "react";

import { Button } from "@/shared/components/ui/Button";

type ConfirmDialogProps = {
  locale?: "en" | "ru";
  open: boolean;
  children?: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  isPending?: boolean;
  cancelLabel?: string;
  loadingLabel?: string;
  intent?: "primary" | "destructive";
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  locale = "ru",
  open,
  children,
  title,
  description,
  confirmLabel,
  isPending = false,
  cancelLabel = "Отмена",
  loadingLabel = "Удаление",
  intent = "destructive",
  error,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    if (open && !dialog.open) {
      document.body.style.overflow = "hidden";
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <dialog
      lang={locale}
      aria-describedby={`${id}-description`}
      aria-labelledby={`${id}-title`}
      className="confirm-dialog m-auto max-h-[calc(100dvh-2rem)] w-[min(calc(100%_-_2rem),32rem)] overflow-y-auto border border-black bg-white p-0 text-black shadow-[0_28px_90px_rgba(0,0,0,0.35)] backdrop:bg-black/60"
      onCancel={(event) => {
        if (isPending) event.preventDefault();
        else onCancel();
      }}
      onClose={onCancel}
      ref={dialogRef}
    >
      <div className="border-b border-black px-5 py-5 sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`editorial-kicker ${intent === "destructive" ? "text-red-700" : "text-[var(--text-muted)]"}`}
            >
              {locale === "ru"
                ? "Подтверждение"
                : intent === "destructive"
                  ? "Confirm removal"
                  : "Confirm change"}
            </p>
            <h2
              className="mt-2 [font-family:var(--font-editorial-title)] text-4xl font-bold leading-none"
              id={`${id}-title`}
            >
              {title}
            </h2>
          </div>
          <Button
            aria-label={locale === "ru" ? "Закрыть окно" : "Close dialog"}
            disabled={isPending}
            onClick={onCancel}
            size="icon"
            variant="text"
          >
            <X aria-hidden="true" size={20} />
          </Button>
        </div>
      </div>
      <div className="px-5 py-6 sm:px-7">
        <p className="text-sm leading-6 text-black/68" id={`${id}-description`}>
          {description}
        </p>
        {children}
        <div className="min-h-8 pt-3">
          {error ? (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            disabled={isPending}
            onClick={onCancel}
            ref={cancelRef}
            variant="tertiary"
          >
            {cancelLabel}
          </Button>
          <Button
            feedback={error ? "error" : "idle"}
            feedbackLabel={error || undefined}
            isLoading={isPending}
            loadingLabel={loadingLabel}
            onClick={onConfirm}
            variant={intent}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
