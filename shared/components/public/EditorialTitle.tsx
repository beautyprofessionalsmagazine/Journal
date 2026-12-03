import type { CSSProperties } from "react";

/** Container-relative type keeps proportions and wraps long editor-authored titles. */
export function EditorialTitle({
  children,
  as: Tag = "h2",
  className = "",
}: {
  children: string;
  as?: "h1" | "h2" | "h3" | "span";
  className?: string;
}) {
  const size = Math.min(24, 180 / Math.max(7, children.length));
  return (
    <Tag className={`editorial-title ${className}`} style={{ "--title-scale": `${size}cqi` } as CSSProperties}>
      {children}
    </Tag>
  );
}
