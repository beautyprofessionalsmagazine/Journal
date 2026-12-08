"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** A dismissible top-layer preview that stays reachable while hovered. */
export function HoverPreview({
  children,
  preview,
  label,
  className = "",
}: {
  children: ReactNode;
  preview: ReactNode;
  label: string;
  className?: string;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  const [active, setActive] = useState(false);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  const close = () => {
    clear();
    panel.current?.hidePopover();
    setActive(false);
  };
  const place = () => {
    if (!anchor.current || !panel.current) return;
    const rect = anchor.current.getBoundingClientRect();
    const popup = panel.current;
    popup.style.left = `${Math.max(12, Math.min(rect.right + 10, innerWidth - popup.offsetWidth - 12))}px`;
    popup.style.top = `${Math.max(12, Math.min(rect.top, innerHeight - popup.offsetHeight - 12))}px`;
  };
  const show = () => {
    clear();
    timer.current = setTimeout(() => {
      setActive(true);
      panel.current?.showPopover();
      place();
      requestAnimationFrame(place);
    }, 250);
  };
  const leave = () => {
    clear();
    timer.current = setTimeout(() => {
      if (
        !anchor.current?.matches(":hover") &&
        !panel.current?.matches(":hover")
      )
        close();
    }, 180);
  };
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (timer.current) clearTimeout(timer.current);
        panel.current?.hidePopover();
        setActive(false);
      }
    };
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, []);
  return (
    <span
      ref={anchor}
      className={`hover-preview-anchor ${className}`}
      onPointerEnter={show}
      onPointerLeave={leave}
      onFocus={show}
      onClick={close}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) leave();
      }}
    >
      {children}
      <div
        ref={panel}
        id={id}
        popover="manual"
        className="hover-preview-panel"
        aria-label={label}
        onPointerEnter={clear}
        onPointerLeave={leave}
      >
        {active && preview}
      </div>
    </span>
  );
}
