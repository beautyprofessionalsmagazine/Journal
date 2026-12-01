"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpenText,
  FileText,
  LayoutDashboard,
  MapPinned,
  type LucideIcon,
  UsersRound,
} from "lucide-react";

type AdminNavLinkProps = {
  displayLabel?: string;
  href: string;
  label: string;
};

export function AdminNavLink({ href, label, displayLabel }: AdminNavLinkProps) {
  const pathname = usePathname();
  const isActive =
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  const Icon = adminNavIcons[label] ?? FileText;

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      className={`admin-nav-link ${isActive ? "is-active" : ""}`}
      href={href}
    >
      <Icon aria-hidden="true" size={16} strokeWidth={1.6} />
      {displayLabel || label}
    </Link>
  );
}

const adminNavIcons: Record<string, LucideIcon> = {
  Overview: LayoutDashboard,
  Articles: FileText,
  Lookbook: BookOpenText,
  Subscriptions: UsersRound,
  Distributors: MapPinned,
  Analytics: BarChart3,
};
