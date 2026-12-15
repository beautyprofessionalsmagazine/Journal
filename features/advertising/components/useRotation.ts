"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { turnAt } from "../lib/model";

export function useRotation(
  durations: number[],
  serverTime: number,
  key?: string,
  progressRoot?: RefObject<HTMLElement | null>,
) {
  const [time, setTime] = useState(serverTime);
  const [paused, setPaused] = useState(false);
  const heldTime = useRef<number | null>(null);
  const toggle = useRef<() => void>(() => {});
  const router = useRouter();
  const schedule = durations.join(",");
  useEffect(() => {
    if (key === undefined) return;
    const seconds = schedule ? schedule.split(",").map(Number) : [];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let epoch = serverTime - performance.now(),
      index = -1;
    let pausedDuration = 0;
    let timer: ReturnType<typeof setTimeout>,
      poll: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    const tick = () => {
      clearTimeout(timer);
      if (document.hidden || !seconds.length || heldTime.current !== null) return;
      const now = performance.now() + epoch - pausedDuration;
      const turn = turnAt(seconds, now);
      if (index !== turn.index) {
        index = turn.index;
        setTime(now);
      }
      progressRoot?.current?.style.setProperty(
        "--turn-progress",
        turn.progress * 100 + "%",
      );
      timer = setTimeout(
        tick,
        progressRoot && !motion.matches
          ? Math.min(100, turn.remaining)
          : turn.remaining,
      );
    };
    // A reader pause affects all slots on this page. Keep polling the published
    // schedule, but resume from the same point in the interrupted turn.
    toggle.current = () => {
      const now = performance.now() + epoch;
      if (heldTime.current === null) {
        heldTime.current = now - pausedDuration;
      } else {
        pausedDuration = now - heldTime.current;
        heldTime.current = null;
      }
      setPaused(heldTime.current !== null);
      tick();
    };
    async function sync() {
      clearTimeout(poll);
      request?.abort();
      tick();
      if (document.hidden) return;
      const controller = (request = new AbortController());
      const start = performance.now();
      try {
        const response = await fetch("/api/advertising/rotation", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(6000),
          ]),
        });
        if (!response.ok) return;
        const snapshot = await response.json();
        if (controller.signal.aborted) return;
        if (snapshot.key !== key) {
          router.refresh();
          return;
        }
        // Compensate for network time and avoid the visitor's wall clock entirely.
        epoch = snapshot.serverTime - (start + performance.now()) / 2;
        tick();
      } catch {
        /* Keep the published schedule advancing while offline. */
      } finally {
        if (!controller.signal.aborted) poll = setTimeout(sync, 15000);
      }
    }
    void sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      clearTimeout(timer);
      clearTimeout(poll);
      request?.abort();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [key, schedule, serverTime, progressRoot, router]);
  return { ...turnAt(durations, time), paused, toggle: () => toggle.current() };
}
