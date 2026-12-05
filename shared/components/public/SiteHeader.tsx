"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/shared/components/ui";
import type { PublicNavigationItem } from "@/shared/config/navigation";
import { SITE } from "@/shared/seo/site";
import { MastheadIcon } from "./MastheadIcon";
import { EditorialIcon, iconForRoute } from "./EditorialIcon";
import "./masthead.css";

type Panel = "search" | "menu";
const routeSymbols = {
  "/articles": "stories",
  "/archive": "archive",
  "/about": "about",
  "/advertise": "advertise",
} as const;

function symbol(item: PublicNavigationItem, category: boolean) {
  const name = category
    ? "section"
    : routeSymbols[item.href as keyof typeof routeSymbols];
  return name ? (
    <MastheadIcon name={name} />
  ) : (
    <EditorialIcon
      name={iconForRoute(item.href)}
      className="hover-arrow editorial-symbol"
    />
  );
}

export function SiteHeader({
  navigation,
}: {
  navigation: PublicNavigationItem[];
}) {
  const pathname = usePathname();
  const id = useId();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const root = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => setCollapsed(window.scrollY > 48);
    const sizePanels = () => {
      if (layer.current)
        layer.current.style.setProperty(
          "--panel-available",
          Math.max(
            0,
            window.innerHeight - layer.current.getBoundingClientRect().top - 12,
          ) + "px",
        );
    };
    const header = root.current;
    const shell = header?.parentElement;
    const surface = header?.firstElementChild;
    const resize = new ResizeObserver(([entry]) => {
      shell?.style.setProperty("--masthead-height", entry.borderBoxSize[0].blockSize + "px");
      sizePanels();
    });
    if (surface) resize.observe(surface, { box: "border-box" });
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", sizePanels);
    return () => {
      resize.disconnect();
      shell?.style.removeProperty("--masthead-height");
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", sizePanels);
    };
  }, []);
  useEffect(() => {
    if (!panel) return;
    const active = document.getElementById(id + panel);
    active
      ?.querySelector<HTMLElement>("input, a")
      ?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest(".journal-masthead :is(.control, .search-panel, .menu-panel)"))
        setPanel(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanel(null);
        opener.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [id, panel]);
  const isCategory = (item: PublicNavigationItem) =>
    item.href.startsWith("/category/") ||
    item.href.startsWith("/articles?category=");
  const children = navigation.flatMap((item) => item.children || []);
  const categories = children.filter(isCategory);
  const explore = Array.from(
    new Map(
      [...navigation, ...children.filter((item) => !isCategory(item))].map(
        (item) => [item.href, item],
      ),
    ).values(),
  );
  const topics = [
    ...categories,
    ...explore.filter((item) =>
      ["/articles", "/archive", "/about", "/current-issue"].includes(item.href),
    ),
  ];
  const trigger = (name: Panel, label: string) => (
    <Button
      variant="text"
      className="control"
      aria-label={name === "menu" ? "Open menu" : "Search articles"}
      aria-haspopup="dialog"
      aria-expanded={panel === name}
      aria-controls={id + name}
      onClick={(e) => {
        opener.current = e.currentTarget;
        setPanel(panel === name ? null : name);
      }}
    >
      {name === "search" && <MastheadIcon name={name} />}
      <span className="label-long">{label}</span>
      {name === "menu" && <MastheadIcon name={name} />}
    </Button>
  );
  const link = (
    item: PublicNavigationItem,
    category: boolean,
    className?: string,
  ) => (
    <Link
      key={item.href}
      className={className}
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
    >
      {item.name}
      {symbol(item, category)}
    </Link>
  );
  return (
    <header
      ref={root}
      className="journal-masthead"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          setPanel(null);
      }}
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest("a"))
          setPanel(null);
      }}
    >
      <div className="site-header" data-collapsed={collapsed}>
        <div className="site-header-inner">
          <div className="brand-row">
            <div className="masthead-side">{trigger("search", "Search")}</div>
            <Link className="logo-link" href="/" aria-label={SITE.name}>
              <Image
                src="/images/velvet/wordmark.webp"
                alt="Velvet"
                width={900}
                height={245}
                priority
              />
            </Link>
            <div className="masthead-side right">{trigger("menu", "Menu")}</div>
          </div>
          {topics.length > 0 && (
            <nav
              className="topic-row"
              aria-label="Main navigation"
              inert={collapsed}
            >
              {topics.map((item, i) => (
                <Fragment key={item.href}>
                  {i > 0 && (
                    <span className="topic-separator" aria-hidden="true">
                      |
                    </span>
                  )}
                  <Link
                    href={item.href}
                    className="topic-link"
                    aria-current={pathname === item.href ? "page" : undefined}
                  >
                    {item.name}
                  </Link>
                </Fragment>
              ))}
            </nav>
          )}
        </div>
        <div ref={layer} className="header-panel-layer">
          <div
            className="search-panel"
            id={id + "search"}
            role="dialog"
            aria-label="Search the magazine"
            inert={panel !== "search"}
            aria-hidden={panel !== "search"}
            data-open={panel === "search"}
          >
            <form role="search" action="/articles" method="get">
              <label className="panel-kicker block" htmlFor={id + "query"}>
                Search the journal
              </label>
              <input
                className="search-field"
                type="search"
                id={id + "query"}
                name="q"
                maxLength={200}
                required
                placeholder="Type to search stories, people, or themes…"
              />
            </form>
            {categories.length > 0 && (
              <div className="interest-grid">
                {categories.map((item) => link(item, true, "interest-chip"))}
              </div>
            )}
          </div>
          <div
            className="menu-panel"
            id={id + "menu"}
            role="dialog"
            aria-label="Explore the magazine"
            inert={panel !== "menu"}
            aria-hidden={panel !== "menu"}
            data-open={panel === "menu"}
          >
            <div className="menu-grid">
              {[
                { title: "Sections", items: categories },
                { title: "Explore", items: explore },
              ]
                .filter((group) => group.items.length)
                .map((group) => (
                  <div className="menu-group" key={group.title}>
                    <h3>{group.title}</h3>
                    <div className="olive-rule" />
                    <ul className="menu-list">
                      {group.items.map((item) => (
                        <li key={item.href}>
                          {link(item, group.title === "Sections")}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
