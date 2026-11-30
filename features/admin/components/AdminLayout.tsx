import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNavLink } from "@/features/admin/components/AdminNavLink";
import { logoutAdminAction } from "@/features/admin/server/admin-auth-actions";
import { Button } from "@/shared/components/ui";

type AdminLayoutProps = {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
};
const adminNavigation = [
  { label: "Overview", href: "/admin" },
  { label: "Articles", href: "/admin/articles" },
  { label: "Site Layout", href: "/admin/site-layout" },
  { label: "Magazine editions", href: "/admin/lookbook" },
  { label: "Subscriptions", href: "/admin/subscriptions" },
  { label: "Distributors", href: "/admin/distributors" },
  { label: "Advertising", href: "/admin/advertising" },
  { label: "Analytics", href: "/admin/analytics" },
];
export function AdminLayout({
  title,
  description,
  action,
  children,
}: AdminLayoutProps) {
  const links = adminNavigation.map((item) => (
    <li key={item.href}>
      <AdminNavLink {...item} />
    </li>
  ));
  return (
    <main className="admin-workspace">
      <a
        className="fixed left-4 top-4 z-[700] -translate-y-24 bg-black px-4 py-3 text-sm text-white focus:translate-y-0"
        href="#admin-content"
      >
        Skip to admin content
      </a>
      <header className="admin-appbar">
        <div className="admin-container admin-appbar-row">
          <Link className="admin-brand" href="/admin">
            Beauty <span>Editorial workspace</span>
          </Link>
          <div className="admin-account-actions">
            <Link href="/" target="_blank" rel="noopener noreferrer">
              View site ↗
            </Link>
            <form action={logoutAdminAction}>
              <Button type="submit" size="sm" variant="text">
                Log out
              </Button>
            </form>
          </div>
        </div>
        <nav
          className="admin-container admin-desktop-nav"
          aria-label="Admin navigation"
        >
          <ul>{links}</ul>
        </nav>
        <details className="admin-mobile-nav admin-container">
          <summary>Workspace navigation</summary>
          <nav aria-label="Admin mobile navigation">
            <ul>{links}</ul>
          </nav>
        </details>
      </header>
      <section id="admin-content" className="admin-container" tabIndex={-1}>
        <header className="admin-page-heading">
          <div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {action}
        </header>
        <div className="admin-content">{children}</div>
      </section>
    </main>
  );
}
