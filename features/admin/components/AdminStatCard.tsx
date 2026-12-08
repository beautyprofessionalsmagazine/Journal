type AdminStatCardProps = {
  label: string;
  value: string;
  detail?: string;
};

export function AdminStatCard({ label, value, detail }: AdminStatCardProps) {
  return (
    <article
      className="border-t border-black bg-white py-5"
      data-reveal
      suppressHydrationWarning
    >
      <p className="[font-family:var(--font-editorial-sans)] text-xs font-semibold uppercase text-black/58">
        {label}
      </p>
      <p className="mt-2 [overflow-wrap:anywhere] [font-family:var(--font-editorial-sans)] text-2xl font-medium leading-none text-black">
        {value}
      </p>
      {detail ? (
        <p className="mt-3 [font-family:var(--font-editorial-body-sans)] text-sm leading-6 text-black/62">
          {detail}
        </p>
      ) : null}
    </article>
  );
}
