/** Keep the focused link in view when a keyboard reader enters the static sequence. */
export function enableKeyboardReading(root: HTMLElement, settle: () => void) {
  const keydown = (event: KeyboardEvent) => {
    if (
      event.key !== "Tab" ||
      root.hasAttribute("data-reading") ||
      !(event.target instanceof HTMLElement)
    )
      return;
    const focused = event.target;
    const top = focused.getBoundingClientRect().top;
    root.setAttribute("data-reading", "");
    settle();
    window.scrollBy({
      top: focused.getBoundingClientRect().top - top,
      behavior: "instant",
    });
  };
  root.addEventListener("keydown", keydown);
  return () => root.removeEventListener("keydown", keydown);
}
