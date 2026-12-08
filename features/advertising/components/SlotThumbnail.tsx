/** A schematic cue only. Availability and occupancy always come from AdSlot. */
export function SlotThumbnail({ slot }: { slot: string }) {
  const y =
    slot === "top"
      ? 6
      : slot === "article:2"
        ? 48
        : slot.startsWith("article:")
          ? 29
          : 43;
  return (
    <svg className="ad-slot-thumbnail" viewBox="0 0 48 64" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="46"
        height="62"
        rx="2"
        fill="var(--surface-default)"
        stroke="var(--border-subtle)"
      />
      <path
        d="M8 18h32M8 24h32M8 36h32M8 42h32M8 54h32"
        stroke="var(--color-liquid-chrome)"
        strokeWidth="3"
      />
      <rect x="6" y={y} width="36" height="9" fill="currentColor" rx="1" />
    </svg>
  );
}
