"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { turnAt } from "../lib/model";

// UTC sets the initial phase across routes. Only explicit local pauses introduce an offset.
export function useRotation(
  durations: number[],
  serverTime: number,
  progressRoot?: RefObject<HTMLElement | null>,
) {
  const [time, setTime] = useState(serverTime);
  const [paused, setPaused] = useState(false);
  const offset = useRef<number | null>(null);
  const frozenAt = useRef<number | null>(null);
  const schedule = durations.join(",");
  useEffect(() => {
    if (!schedule) return;
    const seconds = schedule.split(",").map(Number);
    let timer: ReturnType<typeof setTimeout>;
    let currentIndex = -1;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      const stopped = document.hidden || paused;
      if (stopped) frozenAt.current ??= now;
      else if (frozenAt.current !== null) {
        offset.current = (offset.current ?? 0) + now - frozenAt.current;
        frozenAt.current = null;
      }
      const utc = (frozenAt.current ?? now) - (offset.current ?? 0);
      const { index, remaining, progress } = turnAt(seconds, utc);
      // Progress is paint-only. Re-render the campaign list only at turn boundaries.
      if (index !== currentIndex) {
        currentIndex = index;
        setTime(utc);
      }
      progressRoot?.current?.style.setProperty(
        "--turn-progress",
        progress * 100 + "%",
      );
      if (stopped) return;
      if (progressRoot && !motion.matches)
        timer = setTimeout(tick, Math.min(100, remaining));
      else if (seconds.length > 1) timer = setTimeout(tick, remaining);
    };
    // Keep the server phase for devices with a badly skewed clock.
    const skew = Date.now() - serverTime;
    offset.current ??= Math.abs(skew) > 60000 ? skew : 0;
    timer = setTimeout(tick, 0);
    document.addEventListener("visibilitychange", tick);
    motion.addEventListener("change", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      motion.removeEventListener("change", tick);
    };
  }, [schedule, serverTime, paused, progressRoot]);
  return {
    ...turnAt(durations, time),
    paused,
    toggle: () => setPaused((v) => !v),
  };
}
