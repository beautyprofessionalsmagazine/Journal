import assert from "node:assert/strict";
import { it } from "node:test";
import { lockBodyScroll } from "./body-scroll-lock";

it("restores scrolling after nested dialogs close in either order", () => {
  for (const parentFirst of [true, false]) {
    const body = { style: { overflow: "auto" } } as HTMLElement;
    const parent = lockBodyScroll(body);
    const child = lockBodyScroll(body);
    const [first, last] = parentFirst ? [parent, child] : [child, parent];
    first();
    first(); // Cleanup is safe to repeat.
    assert.equal(body.style.overflow, "hidden");
    last();
    assert.equal(body.style.overflow, "auto");
    lockBodyScroll(body)();
    assert.equal(body.style.overflow, "auto");
  }
});
