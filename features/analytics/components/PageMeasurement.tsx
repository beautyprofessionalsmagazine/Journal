"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
/** Counts active foreground time; background tabs and private previews never emit. */
export function PageMeasurement({
  token,
  path,
}: {
  token: string;
  path: string;
}) {
  const pathname = usePathname();
  const [id] = useState(() => crypto.randomUUID());
  useEffect(() => {
    if (!token || pathname !== path || window.top !== window.self) return;
    let activeMs = 0,
      last = performance.now(),
      started = false,
      lastInteraction = last;
    const device =
      innerWidth < 640 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop";
    const tick = () => {
      const now = performance.now();
      if (
        document.visibilityState === "visible" &&
        document.hasFocus() &&
        now - lastInteraction < 60000
      )
        activeMs += Math.min(now - last, 15000);
      last = now;
    };
    const send = () => {
      tick();
      if (!started && document.visibilityState !== "visible") return;
      started = true;
      void fetch("/api/analytics/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-article-view": "1" },
        body: JSON.stringify({
          token,
          id,
          device,
          activeMs: Math.min(1800000, Math.round(activeMs)),
        }),
        keepalive: true,
      }).catch(() => {});
    };
    const interact = () => {
      tick();
      lastInteraction = performance.now();
    };
    const visibility = () => {
      send();
      if (document.visibilityState === "visible")
        lastInteraction = performance.now();
    };
    send();
    const interval = setInterval(send, 10000);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", send);
    window.addEventListener("focus", interact);
    window.addEventListener("blur", send);
    for (const event of ["pointerdown", "keydown", "scroll"]) {
      window.addEventListener(event, interact, { passive: true });
    }
    return () => {
      send();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", send);
      window.removeEventListener("focus", interact);
      window.removeEventListener("blur", send);
      for (const event of ["pointerdown", "keydown", "scroll"])
        window.removeEventListener(event, interact);
    };
  }, [token, path, pathname, id]);
  return null;
}
