const locks = new WeakMap<HTMLElement, { count: number; overflow: string }>();

/** Each open dialog owns one lock; nested dialogs may close in any order. */
export function lockBodyScroll(body: HTMLElement) {
  const state = locks.get(body) ?? { count: 0, overflow: body.style.overflow };
  state.count += 1;
  locks.set(body, state);
  body.style.overflow = "hidden";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    state.count -= 1;
    if (state.count === 0) {
      body.style.overflow = state.overflow;
      locks.delete(body);
    }
  };
}
