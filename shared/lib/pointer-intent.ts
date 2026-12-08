export type PointerPoint = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
/** Directional safe corridor with 15° tolerance; no invisible DOM blocking clicks.
 * Reference: https://react-aria.adobe.com/blog/creating-a-pointer-friendly-submenu-experience
 */
export function movingTowardSubmenu(previous: PointerPoint, current: PointerPoint, bounds: Bounds) {
  const right = previous.x < bounds.left;
  const left = previous.x > bounds.right;
  if (!right && !left) return false;
  const direction = right ? 1 : -1;
  const dx = (current.x - previous.x) * direction;
  if (dx <= 0) return false;
  const distance = ((right ? bounds.left : bounds.right) - previous.x) * direction;
  const angle = Math.atan2(current.y - previous.y, dx);
  const tolerance = Math.PI / 12;
  return angle >= Math.atan2(bounds.top - previous.y, distance) - tolerance &&
    angle <= Math.atan2(bounds.bottom - previous.y, distance) + tolerance;
}
