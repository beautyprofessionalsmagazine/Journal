"use client";

import { useLayoutEffect, useRef } from "react";

/** Measure the rendered face, including optical sizing and inter-letter tracking. */
export function FittedSectionTitle({ title, font }: { title: string; font?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const heading = ref.current;
    const letters = heading?.firstElementChild;
    if (!heading || !letters) return;

    let active = true;
    const fit = () => {
      const width = heading.clientWidth;
      if (!active || !width) return;
      let size = parseFloat(getComputedStyle(heading).fontSize);
      for (let pass = 0; pass < 5; pass++) {
        // Inline layout includes tracking after the final letter.
        const advance = letters.getBoundingClientRect().width - size * 0.1;
        if (advance <= 0 || Math.abs(advance - width) < 0.25) break;
        size *= width / advance;
        heading.style.fontSize = size + "px";
      }
    };
    let lastWidth = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== lastWidth) {
        lastWidth = entry.contentRect.width;
        fit();
      }
    });
    observer.observe(heading);
    fit();
    document.fonts.ready.then(fit);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      active = false;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [title, font]);

  return (
    <h2
      aria-label={title}
      ref={ref}
      className="fitted-section-title"
      style={{ fontSize: `${125 / Math.max(1, title.length)}cqi` }}
    >
      <span aria-hidden="true">{Array.from(title, (letter, index) => <span key={index} className="letterpress-char">{letter === " " ? "\u00a0" : letter}</span>)}</span>
    </h2>
  );
}
