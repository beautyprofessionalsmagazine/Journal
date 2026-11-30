"use client";

import { ChevronDown, Menu, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NavigationDialog } from "./NavigationDialog";
import type { PublicNavigationItem } from "@/shared/config/navigation";
import { Button } from "@/shared/components/ui";

export function SiteHeader({
  navigation,
}: {
  navigation: PublicNavigationItem[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [dialog, setDialog] = useState<"menu" | "search" | null>(null);
  useEffect(() => {
    let previous = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      if (y < 24) setCollapsed(false);
      else if (y > 112 && y >= previous) setCollapsed(true);
      previous = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const active = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  function searchForm() {
    return (
      <form
        action="/articles"
        method="get"
        className="global-search"
        role="search"
        noValidate
      >
        <label htmlFor="global-query">Search stories, authors and ideas</label>
        <div>
          <input
            className="input-control"
            id="global-query"
            name="q"
            type="search"
            placeholder="Search the magazine"
            maxLength={200}
            required
          />
          <Button type="submit">Search</Button>
        </div>
      </form>
    );
  }
  return (
    <>
      <div className="header-space" aria-hidden="true" />
      <header
        className="site-header-surface adaptive-header"
        data-collapsed={collapsed}
      >
        <div className="site-container masthead-row">
          <Button
            className="header-control menu-trigger"
            variant="secondaryInverse"
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={dialog === "menu"}
            onClick={() => setDialog("menu")}
          >
            <Menu size={21} />
            <span className="header-control-label">Menu</span>
          </Button>
          <Link className="magazine-wordmark" href="/">
            <span>Magazine</span>
            <strong>Beauty</strong>
            <span>Professionals</span>
          </Link>
          <Button
            className="header-control search-trigger"
            variant="secondaryInverse"
            type="button"
            aria-label="Search articles"
            aria-haspopup="dialog"
            onClick={() => setDialog("search")}
          >
            <Search size={20} />
            <span className="header-control-label">Search</span>
          </Button>
        </div>
        <nav
          className="desktop-navigation"
          aria-label="Main navigation"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              const details = (e.target as HTMLElement).closest("details");
              details?.removeAttribute("open");
              details?.querySelector("summary")?.focus();
            }
          }}
        >
          <ul>
            {navigation
              .find((item) => item.href === "/articles")
              ?.children?.slice(0, 3)
              .map((item) => (
                <li className="desktop-topic" key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={
                      pathname === item.href
                        ? "page"
                        : active(item.href)
                          ? "true"
                          : undefined
                    }
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={
                    pathname === item.href
                      ? "page"
                      : active(item.href) ||
                          item.children?.some((child) => active(child.href))
                        ? "true"
                        : undefined
                  }
                >
                  {item.name}
                </Link>
                {item.children?.length ? (
                  <details className="nav-disclosure">
                    <summary aria-label={`Explore ${item.name}`}>
                      <ChevronDown size={14} />
                    </summary>
                    <div>
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          aria-current={
                            pathname === child.href
                              ? "page"
                              : active(child.href)
                                ? "true"
                                : undefined
                          }
                          onClick={(e) =>
                            e.currentTarget
                              .closest("details")
                              ?.removeAttribute("open")
                          }
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <NavigationDialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={
          dialog === "search" ? "Search the magazine" : "Explore the magazine"
        }
      >
        {searchForm()}
        {dialog === "menu" ? (
          <nav aria-label="Magazine menu" className="drawer-navigation">
            {navigation.map((item) => (
              <div key={item.href}>
                <Link
                  href={item.href}
                  aria-current={
                    pathname === item.href
                      ? "page"
                      : active(item.href) ||
                          item.children?.some((child) => active(child.href))
                        ? "true"
                        : undefined
                  }
                  onClick={() => setDialog(null)}
                >
                  {item.name}
                </Link>
                {item.children?.length ? (
                  <details>
                    <summary>Explore {item.name}</summary>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        aria-current={
                          pathname === child.href
                            ? "page"
                            : active(child.href)
                              ? "true"
                              : undefined
                        }
                        onClick={() => setDialog(null)}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </details>
                ) : null}
              </div>
            ))}
          </nav>
        ) : null}
      </NavigationDialog>
    </>
  );
}
