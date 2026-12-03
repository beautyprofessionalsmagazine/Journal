import type { CSSProperties } from "react";
import { prataAdvances, prataKerning } from "@/shared/config/prata-metrics";

/** Container-relative type keeps proportions and wraps long editor-authored titles. */
export function EditorialTitle({
  children,
  as: Tag = "h2",
  className = "",
  uppercase = false,
}: {
  children: string;
  as?: "h1" | "h2" | "h3" | "span";
  className?: string;
  uppercase?: boolean;
}) {
  const text = uppercase ? children.toUpperCase() : children;
  const characters = Array.from(text);
  const width = characters.reduce(
    (sum, character, index) =>
      sum +
      (prataAdvances[character] ?? 0.62) +
      (index ? (prataKerning[characters[index - 1] + character] ?? 0) : 0),
    0,
  );
  const size = Math.min(40, 99 / Math.max(1, width - 0.04 * characters.length));
  return (
    <Tag
      className={`editorial-title ${className}`}
      style={
        {
          "--title-scale": `${size}cqi`,
          letterSpacing: "-.04em",
        } as CSSProperties
      }
    >
      {text}
    </Tag>
  );
}
