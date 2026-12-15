import { useEffect, useRef, useState, type RefObject } from "react";

type Point = { x: number; y: number };
const point = (t: Touch) => ({ x: t.clientX, y: t.clientY });
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const initial = { x: 0, y: 0, scale: 1 };

export function useMagazineGestures(
  stage: RefObject<HTMLDivElement | null>,
  turn: (direction: number) => void,
  busy: boolean,
) {
  const [view, setView] = useState(initial);
  const [resolution, setResolution] = useState(1);
  const current = useRef(initial);
  const suppress = useRef(0);
  const onTurn = useRef(turn);
  useEffect(() => {
    onTurn.current = turn;
  }, [turn]);
  useEffect(() => {
    const timeout = setTimeout(() => setResolution(view.scale), 180);
    return () => clearTimeout(timeout);
  }, [view.scale]);
  function update(next: typeof initial) {
    const el = stage.current;
    if (!el) return;
    const clamp = (v: number, size: number) => {
      const limit = ((next.scale - 1) * size) / 2;
      return Math.max(-limit, Math.min(limit, v));
    };
    current.current = {
      scale: next.scale,
      x: clamp(next.x, el.clientWidth),
      y: clamp(next.y, el.clientHeight),
    };
    setView(current.current);
  }
  function zoom(scale: number, from: Point = { x: 0, y: 0 }, to = from) {
    const old = current.current;
    scale = Math.max(1, Math.min(4, scale));
    update({
      scale,
      x: to.x - ((from.x - old.x) * scale) / old.scale,
      y: to.y - ((from.y - old.y) * scale) / old.scale,
    });
  }
  useEffect(() => {
    const el = stage.current!;
    let origin: Point | undefined,
      previous: Point | undefined,
      span = 0,
      locked = false;
    function start(e: TouchEvent) {
      const a = point(e.touches[0]);
      if (e.touches.length > 1) {
        const b = point(e.touches[1]);
        previous = middle(a, b);
        span = distance(a, b);
        locked = true;
        if (e.cancelable) e.preventDefault();
      } else {
        origin = previous = a;
        locked = current.current.scale > 1;
      }
    }
    function move(e: TouchEvent) {
      if (!previous || busy) return;
      const a = point(e.touches[0]);
      if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        const b = point(e.touches[1]),
          mid = middle(a, b),
          rect = el.getBoundingClientRect();
        const local = (p: Point) => ({
          x: p.x - rect.left - rect.width / 2,
          y: p.y - rect.top - rect.height / 2,
        });
        const next = distance(a, b);
        if (span)
          zoom(
            (current.current.scale * next) / span,
            local(previous),
            local(mid),
          );
        span = next;
        previous = mid;
        locked = true;
      } else if (current.current.scale > 1) {
        if (e.cancelable) e.preventDefault();
        const v = current.current;
        update({ ...v, x: v.x + a.x - previous.x, y: v.y + a.y - previous.y });
        previous = a;
        locked = true;
      } else if (
        origin &&
        Math.abs(a.y - origin.y) > 12 &&
        Math.abs(a.y - origin.y) > Math.abs(a.x - origin.x)
      )
        locked = true;
    }
    function end(e: TouchEvent) {
      if (e.touches.length) {
        previous = point(e.touches[0]);
        locked = true;
        return;
      }
      if (origin) {
        const p = point(e.changedTouches[0]);
        const dx = p.x - origin.x,
          dy = p.y - origin.y;
        if (locked || distance(p, origin) > 8)
          suppress.current = Date.now() + 650;
        if (
          !locked &&
          !busy &&
          Math.abs(dx) > 36 &&
          Math.abs(dx) > Math.abs(dy) * 1.4
        )
          onTurn.current(dx < 0 ? 1 : -1);
      }
      origin = previous = undefined;
      span = 0;
    }
    function cancel() {
      locked = true;
      origin = previous = undefined;
      suppress.current = Date.now() + 650;
    }
    el.addEventListener("touchstart", start, { passive: false });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", cancel);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", cancel);
    };
    // Handlers use refs to retain a gesture across zoom updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, busy]);
  return {
    view,
    resolution,
    zoom,
    click: (dir: number) => {
      if (Date.now() > suppress.current && view.scale === 1) turn(dir);
    },
  };
}
