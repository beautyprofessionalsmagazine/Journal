import type { ReactNode } from "react";

/** Compact production panels shared by the remaining admin workspaces. */
export function WorkspacePanel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`workspace-panel ${className}`}>
      <header className="workspace-panel-heading">
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

export function WorkspaceMetrics({
  items,
}: {
  items: {
    label: string;
    value: number | string;
    detail?: string;
    icon?: ReactNode;
  }[];
}) {
  return (
    <dl
      className={`workspace-metrics${items.length > 4 ? " workspace-metrics-many" : ""}`}
    >
      {items.map(({ label, value, detail, icon }) => (
        <div key={label}>
          <dt>
            {icon}
            {label}
          </dt>
          <dd>
            {typeof value === "number" ? value.toLocaleString("ru-RU") : value}
            {detail && <span>{detail}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Width is relative to the largest visible value; the written value is authoritative. */
export function WorkspaceBar({
  value,
  maximum,
}: {
  value: number;
  maximum: number;
}) {
  return (
    <span className="workspace-bar" aria-hidden="true">
      <span
        style={{
          width: `${maximum > 0 ? Math.max(0, Math.min(100, (value / maximum) * 100)) : 0}%`,
        }}
      />
    </span>
  );
}
