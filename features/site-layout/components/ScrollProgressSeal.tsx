"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/shared/components/ui";

export function ScrollProgressSeal({ targetId }: { targetId: string }) {
  const seal = useRef<HTMLButtonElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const target = document.getElementById(targetId);
    const button = seal.current!;
    if (!target) return;
    const header = document.querySelector(".journal-masthead .site-header");
    const destination = () =>
      Math.max(
        0,
        target.getBoundingClientRect().top +
          scrollY -
          (header?.getBoundingClientRect().height ?? 0),
      );
    let frame = 0;
    function update() {
      frame = 0;
      const start = destination();
      const remaining =
        document.documentElement.scrollHeight - innerHeight - start;
      const progress = Math.min(
        1,
        Math.max(0, (scrollY - start) / Math.max(1, remaining)),
      );
      ring.current?.setAttribute(
        "stroke-dashoffset",
        String(100 * (1 - progress)),
      );
      const visible =
        scrollY >
        start +
          (header?.getBoundingClientRect().height ?? 0) +
          innerHeight * 0.45;
      button.inert = !visible;
      button.toggleAttribute("data-visible", visible);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function go() {
      target!.focus({ preventScroll: true });
      window.scrollTo({
        top: destination(),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    observer.observe(target);
    if (header) observer.observe(header);
    ScrollTrigger.addEventListener("refresh", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    button.addEventListener("click", go);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      ScrollTrigger.removeEventListener("refresh", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      button.removeEventListener("click", go);
    };
  }, [targetId]);
  return (
    <Button
      variant="icon"
      className="stories-seal"
      ref={seal}
      inert
      title="Back to stories"
      aria-label="Back to stories"
    >
      <svg viewBox="0 0 64 64" fill="none" strokeWidth="2.5" aria-hidden="true">
        <circle cx="32" cy="32" r="29" stroke="#e2d3ce" />
        <circle
          ref={ring}
          cx="32"
          cy="32"
          r="29"
          pathLength="100"
          stroke="var(--olive-500)"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset="100"
          transform="rotate(-90 32 32)"
        />
        <path
          d="M32 40V24m-6 6 6-6 6 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </Button>
  );
}
