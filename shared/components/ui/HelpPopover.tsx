"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { Button } from "./Button";

/** Native top-layer hint. Hover/focus previews; click pins; Escape/outside dismiss. */
export function HelpPopover({ title, children, contentId }: { title: string; children: ReactNode; contentId?: string }) {
  const generatedId = useId();
  const id = contentId || generatedId;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pinned = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const show = () => { clearTimeout(timer.current); panel.current?.showPopover(); };
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { if (!pinned.current && !panel.current?.contains(document.activeElement) && document.activeElement !== trigger.current) panel.current?.hidePopover(); }, 160); };
  useEffect(() => {
    function place() {
      if (!panel.current?.matches(":popover-open") || !trigger.current) return;
      const rect = trigger.current.getBoundingClientRect();
      panel.current.style.left = `${Math.max(12, Math.min(rect.right - panel.current.offsetWidth, window.innerWidth - panel.current.offsetWidth - 12))}px`;
      panel.current.style.top = `${Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - panel.current.offsetHeight - 12))}px`;
    }
    const node = panel.current;
    function toggle() {
      const visible = !!node?.matches(":popover-open");
      setOpen(visible);
      if (!visible) pinned.current = false;
      place();
    }
    node?.addEventListener("toggle", toggle);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { clearTimeout(timer.current); node?.removeEventListener("toggle", toggle); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, []);
  return <span className="article-views-help">
    <Button ref={trigger} variant="text" size="icon" aria-label={title} aria-controls={id} aria-expanded={open}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") show(); }} onPointerLeave={leave}
      onFocus={show} onBlur={leave}
      onClick={() => { if (pinned.current) { pinned.current = false; panel.current?.hidePopover(); } else { pinned.current = true; show(); } }}>
      <CircleHelp size={16} aria-hidden="true" />
    </Button>
    <div ref={panel} id={id} popover="auto" className="article-views-help-panel" onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={leave}>
      <h3>{title}</h3>{children}
    </div>
  </span>;
}
