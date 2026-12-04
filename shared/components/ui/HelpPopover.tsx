"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { Button } from "./Button";
export function HelpPopover({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function place() {
      if (!panel.current?.matches(":popover-open") || !trigger.current) return;
      const rect = trigger.current.getBoundingClientRect();
      panel.current.style.left = `${Math.max(12, Math.min(rect.right - panel.current.offsetWidth, window.innerWidth - panel.current.offsetWidth - 12))}px`;
      panel.current.style.top = `${Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - panel.current.offsetHeight - 12))}px`;
    }
    const node = panel.current;
    node?.addEventListener("toggle", place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      node?.removeEventListener("toggle", place);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, []);
  return (
    <span className="article-views-help">
      <Button
        ref={trigger}
        variant="text"
        size="icon"
        popoverTarget={id}
        aria-label={title}
        title={title}
      >
        <CircleHelp size={16} aria-hidden="true" />
      </Button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        className="article-views-help-panel"
      >
        <h3>{title}</h3>
        {children}
      </div>
    </span>
  );
}
