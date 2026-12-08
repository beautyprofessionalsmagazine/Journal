"use client";
import { useEffect } from "react";
export function PreviewDiagnostics() {
  useEffect(() => {
    const report = () =>
      window.parent.postMessage(
        {
          type: "layout-preview-health",
          brokenImages:
            [...document.images].filter((i) => i.complete && !i.naturalWidth)
              .length +
            document.querySelectorAll(".editorial-image-fallback").length,
        },
        window.location.origin,
      );
    const timer = window.setInterval(report, 3000);
    window.addEventListener("error", report, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("error", report, true);
    };
  }, []);
  return null;
}
