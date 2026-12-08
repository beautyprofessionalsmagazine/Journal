"use client";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/shared/components/ui";
export type EditorSection = { id: string; label: string; icon: LucideIcon };
export function EditorSectionNav({
  sections,
  label,
  className = "",
  activeId,
  onNavigate,
}: {
  sections: EditorSection[];
  label: string;
  className?: string;
  activeId?: string;
  onNavigate?: (id: string) => void;
}) {
  const [selected, setSelected] = useState(sections[0]?.id);
  return (
    <nav className={`editor-section-nav ${className}`} aria-label={label}>
      {sections.map(({ id, label: name, icon: Icon }) => (
        <Button
          key={id}
          variant="tertiary"
          size="sm"
          aria-current={(activeId || selected) === id ? "step" : undefined}
          onClick={() => {
            setSelected(id);
            if (onNavigate) onNavigate(id);
            else {
              const section = document.getElementById(id);
              section?.setAttribute("tabindex", "-1");
              section?.scrollIntoView({ block: "start", behavior: "instant" });
              section?.focus({ preventScroll: true });
            }
          }}
        >
          <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
          <span>{name}</span>
        </Button>
      ))}
    </nav>
  );
}
