"use client";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { Monitor, Smartphone, Tablet, X } from "lucide-react";
import { Button } from "./Button";
import { lockBodyScroll } from "@/shared/lib/body-scroll-lock";

/** Native top-layer dialog, shared by dashboard previews and editors. */
export function Modal({
  open,
  onClose,
  title,
  children,
  className = "",
  actions,
  closeLabel = "Закрыть",
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  closeLabel?: string;
  /** Pointer activation does not focus buttons in Safari; pass the actual opener. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const node = ref.current!;
    const previous = returnFocusRef?.current ?? document.activeElement as HTMLElement | null;
    node.showModal();
    const releaseScroll = lockBodyScroll(document.body);
    return () => {
      node.close();
      releaseScroll();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open, returnFocusRef]);
  return (
    <dialog
      ref={ref}
      className={`workspace-modal ${className}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <div className="workspace-modal-actions">
          {actions}
          <Button
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X size={18} />
          </Button>
        </div>
      </header>
      {open && <div className="workspace-modal-body">{children}</div>}
    </dialog>
  );
}

export function DeviceSwitch({
  width,
  onChange,
}: {
  width: number;
  onChange: (width: number) => void;
}) {
  return (
    <div
      className="workspace-device-switch"
      role="group"
      aria-label="Размер экрана"
    >
      {(
        [
          [1440, Monitor, "Компьютер"],
          [768, Tablet, "Планшет"],
          [375, Smartphone, "Телефон"],
        ] as const
      ).map(([value, Icon, label]) => (
        <Button
          key={value}
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          aria-pressed={width === value}
          onClick={() => onChange(value)}
        >
          <Icon size={17} />
        </Button>
      ))}
    </div>
  );
}
