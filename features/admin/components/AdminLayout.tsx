import type { ReactNode } from "react";
import { AdminHeader } from "./AdminHeader";

type AdminLayoutProps = {
  locale?: "en" | "ru";
  title: string;
  description?: string;
  context?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};
export function AdminLayout({
  locale = "en",
  title,
  description,
  action,
  context,
  children,
}: AdminLayoutProps) {
  const ru = locale === "ru";
  return (
    <main
      className="admin-workspace"
      lang={locale}
      aria-label={ru ? "Редакционная панель" : "Editorial workspace"}
    >
      <a
        className="fixed left-4 top-4 z-[700] -translate-y-24 bg-black px-4 py-3 text-sm text-white focus:translate-y-0"
        href="#admin-content"
      >
        {ru ? "Перейти к содержимому" : "Skip to admin content"}
      </a>
      <AdminHeader locale={locale} context={context} />
      <section id="admin-content" className="admin-container" tabIndex={-1}>
        <header className="admin-page-heading">
          <div>
            <h1>{title}</h1>
            {description && <p>{description}</p>}
          </div>
          {action}
        </header>
        <div className="admin-content">{children}</div>
      </section>
    </main>
  );
}
