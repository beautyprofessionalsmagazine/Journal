import type { ReactNode } from "react";
import { AdminHeader } from "./AdminHeader";

type AdminLayoutProps = {
  locale?: "en" | "ru";
  title: string;
  customHeading?:boolean;
  count?: number;
  description?: string;
  context?: ReactNode;
  action?: ReactNode;
  statistics?: ReactNode;
  children: ReactNode;
};
export function AdminLayout({
  locale = "ru",
  title, customHeading,
  count,
  action,
  statistics,
  context,
  children,
}: AdminLayoutProps) {
  const ru = locale === "ru";
  return (
    <main
      className="admin-workspace"
      lang={locale}
      aria-label={ru ? "Редакционная панель" : "Панель редакции"}
    >
      <a
        className="fixed left-4 top-4 z-[700] -translate-y-24 bg-black px-4 py-3 text-sm text-white focus:translate-y-0"
        href="#admin-content"
      >
        {ru ? "Перейти к содержимому" : "Перейти к содержимому"}
      </a>
      <AdminHeader locale={locale} context={context} />
      <section id="admin-content" className="admin-container" tabIndex={-1}>
        {!customHeading && <header
          className={`admin-page-heading${statistics ? " admin-heading-with-statistics" : ""}`}
        >
          <div className="admin-heading-title">
            <h1>{title}</h1>
            {count !== undefined && (
              <span className="admin-heading-count">
                {count.toLocaleString("ru-RU")}
              </span>
            )}
          </div>
          {statistics && (
            <div className="admin-heading-statistics">{statistics}</div>
          )}
          {action && <div className="admin-heading-action-row">{action}</div>}
        </header>}
        <div className="admin-content">{children}</div>
      </section>
    </main>
  );
}
