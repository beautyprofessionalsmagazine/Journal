type TagBadgeProps = {
  label: string;
};

export function TagBadge({ label }: TagBadgeProps) {
  return (
    <span className="inline-flex border border-black/15 px-2 py-1 text-base font-normal text-black">
      {label}
    </span>
  );
}
