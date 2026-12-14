"use client";
import { useEffect, useRef, useState } from "react";
import { turnAt } from "../lib/model";

// UTC sets the initial phase across routes. Only explicit local pauses introduce an offset.
export function useRotation(
  durations: number[],
  serverTime: number,
  showProgress = false,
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
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      if (document.hidden || paused) {
        frozenAt.current ??= now;
        setTime(frozenAt.current - (offset.current ?? 0));
        return;
      }
      if (frozenAt.current !== null) {
        offset.current = (offset.current ?? 0) + now - frozenAt.current;
        frozenAt.current = null;
      }
      const utc = now - (offset.current ?? 0);
      setTime(utc);
      const { remaining } = turnAt(seconds, utc);
      if (showProgress || seconds.length > 1)
        timer = setTimeout(
          tick,
          showProgress ? Math.min(100, remaining) : remaining,
        );
    };
    // Keep the server phase for devices with a badly skewed clock.
    const skew = Date.now() - serverTime;
    offset.current ??= Math.abs(skew) > 60000 ? skew : 0;
    timer = setTimeout(tick, 0);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [schedule, serverTime, paused, showProgress]);
  return {
    ...turnAt(durations, time),
    paused,
    toggle: () => setPaused((v) => !v),
  };
}
