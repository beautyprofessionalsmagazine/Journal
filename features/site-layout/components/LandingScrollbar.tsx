"use client";

import { useEffect, useRef } from "react";

/** Overlay only the thumb. The window still owns scroll, history and keyboard navigation. */
export function LandingScrollbar() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const control = ref.current!;
    const desktop = matchMedia("(pointer: fine) and (forced-colors: none)");
    let frame = 0;
    function measure() {
      frame = 0;
      if (!desktop.matches) return;
      const height = document.documentElement.scrollHeight;
      const max = Math.max(0, height - innerHeight);
      control.hidden = !max;
      control.max = String(max);
      control.value = String(Math.round(scrollY));
      control.style.setProperty(
        "--thumb",
        Math.max(40, Math.round(innerHeight ** 2 / height)) + "px",
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    control.dataset.ready = "";
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    desktop.addEventListener("change", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      desktop.removeEventListener("change", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, []);
  return (
    <input
      ref={ref}
      type="range"
      className="landing-scrollbar"
      min="0"
      step="1"
      aria-label="Page scroll position"
      aria-orientation="vertical"
      onInput={(e) =>
        window.scrollTo({
          top: e.currentTarget.valueAsNumber,
          behavior: "instant",
        })
      }
      onKeyDown={(e) => {
        const amount = {
          ArrowUp: -40,
          ArrowDown: 40,
          PageUp: -innerHeight,
          PageDown: innerHeight,
          Home: -scrollY,
          End: document.documentElement.scrollHeight - innerHeight - scrollY,
        }[e.key];
        if (amount !== undefined) {
          e.preventDefault();
          window.scrollBy({ top: amount, behavior: "instant" });
        }
      }}
    />
  );
}
