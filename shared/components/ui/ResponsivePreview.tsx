"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
export function ResponsivePreview({
  width,
  children,
}: {
  width: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(1000);
  useEffect(() => {
    const observer = new ResizeObserver((entries) =>
      setAvailable(entries[0].contentRect.width),
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(1, available / width);
  return (
    <div
      ref={ref}
      className="preview-stage"
      style={{ height: 900 * scale + 2 }}
    >
      <div
        style={{
          width,
          height: 900,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          marginInline: available > width ? (available - width) / 2 : 0,
        }}
      >
        {children}
      </div>
    </div>
  );
}
