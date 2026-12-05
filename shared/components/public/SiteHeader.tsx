"use client";

import { EditorialIcon, iconForRoute } from "./EditorialIcon";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { NavigationDialog } from "./NavigationDialog";
import type { PublicNavigationItem } from "@/shared/config/navigation";
import { Button } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";

gsap.registerPlugin(useGSAP);

const categoryArt: Record<string, string> = {
  Fashion: "fashion-space",
  Beauty: "spark",
  Culture: "architecture",
  Living: "garden",
};

function NavigationItem({
  item,
  pathname,
}: {
  item: PublicNavigationItem;
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const itemRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      if (itemRef.current?.contains(document.activeElement))
        itemRef.current.querySelector("button")?.focus();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [open]);
  const active =
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`) ||
    item.children?.some((child) => pathname === child.href);
  return (
    <li
      ref={itemRef}
      className="navigation-item"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !item.href.startsWith("/category/") && !item.href.startsWith("/articles?category=")) setOpen(true);
      }}
      onPointerLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          e.currentTarget.querySelector("button")?.focus();
          e.stopPropagation();
        }
        if (e.key === "ArrowDown" && item.children?.length) {
          e.preventDefault();
          setOpen(true);
          requestAnimationFrame(() =>
            document.getElementById(id)?.querySelector("a")?.focus(),
          );
        }
      }}
    >
      <Link
        href={item.href}
        aria-current={
          pathname === item.href ? "page" : active ? "true" : undefined
        }
      >
        {["/about", "/subscribe"].includes(item.href) && (
          <EditorialIcon name={iconForRoute(item.href)} size={19} />
        )}
        {item.name}
      </Link>
      {item.children?.length ? (
        <>
          <button
            type="button"
            className="nav-disclosure-trigger"
            aria-label={`Explore ${item.name}`}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            <EditorialIcon name="down" size={16} />
          </button>
          <div
            id={id}
            className="navigation-submenu"
            data-open={open}
            inert={!open}
          >
            <ul>
              {item.children.map((child) => (
                <NavigationItem
                  key={child.href}
                  item={child}
                  pathname={pathname}
                />
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </li>
  );
}

export function SiteHeader({
  navigation,
}: {
  navigation: PublicNavigationItem[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mode, setMode] = useState<"menu" | "search">("menu");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const header = ref.current;
      const reservation = header?.parentElement;
      if (!header || !reservation) return;
      // The 90px expansion scrolls away with the page. The remaining 64px
      // stays sticky, so the hero never exposes an empty reservation beneath it.
      const setProgress = gsap.quickSetter(header, "--header-collapse");
      const update = () => {
        const progress = matchMedia("(min-width: 1024px)").matches
          ? Math.min(
              1,
              Math.max(0, -reservation.getBoundingClientRect().top / 90),
            )
          : 0;
        setProgress(progress);
        setCollapsed(progress > 0 || window.scrollY > 24);
      };
      update();
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      return () => {
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      };
    },
    { scope: ref },
  );
  const categories =
    navigation
      .find((item) => item.href === "/articles")
      ?.children?.filter((item) => item.href.startsWith("/category/")) ?? [];
  const utilities = navigation.flatMap((item) => [
    item,
    ...(item.children?.filter(
      (child) => !child.href.startsWith("/category/"),
    ) ?? []),
  ]);
  const show = (next: "menu" | "search") => {
    setMode(next);
    setOpen(true);
  };
  return (
    <>
      <div className="masthead-reservation">
        <header
          ref={ref}
          className="site-header-surface adaptive-header"
          data-collapsed={collapsed}
        >
          <div className="site-container masthead-row">
            <Button
              className="header-control search-trigger"
              variant="secondaryInverse"
              type="button"
              aria-label="Search articles"
              aria-haspopup="dialog"
              aria-expanded={open && mode === "search"}
              onClick={(event) => {
                openerRef.current = event.currentTarget;
                show("search");
              }}
            >
              <EditorialIcon name="search" size={21} />
              <span className="header-control-label">Search</span>
            </Button>
            <Link className="magazine-wordmark" href="/" aria-label={SITE.name}>
              <Image
                src="/images/velvet/wordmark.webp"
                alt="Velvet"
                width={900}
                height={245}
                priority
                className="velvet-wordmark"
              />
            </Link>
            <Button
              className="header-control menu-trigger"
              variant="secondaryInverse"
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open && mode === "menu"}
              onClick={(event) => {
                openerRef.current = event.currentTarget;
                show("menu");
              }}
            >
              <span className="header-control-label">Menu</span>
              <EditorialIcon name="menu" size={23} />
            </Button>
          </div>
          <nav
            className="desktop-navigation"
            aria-label="Main navigation"
            inert={collapsed}
          >
            <ul>
              {categories.map((item) => (
                <NavigationItem
                  item={item}
                  pathname={pathname}
                  key={item.href}
                />
              ))}
              {navigation.filter((item) => !["/about", "/subscribe"].includes(item.href)).map((item) => (
                <NavigationItem
                  item={item}
                  pathname={pathname}
                  key={item.href}
                />
              ))}
            </ul>
          </nav>
        </header>
      </div>
      <NavigationDialog
        open={open}
        initialFocus={mode === "search" ? "search" : "navigation"}
        returnFocusRef={openerRef}
        onClose={() => setOpen(false)}
        title={
          mode === "search" ? "Search the magazine" : "Explore the magazine"
        }
      >
        <div
          className={`magazine-menu ${mode === "search" ? "search-only" : categories.length ? "" : "menu-no-art"}`}
        >
          <form
            action="/articles"
            method="get"
            className="global-search"
            role="search"
          >
            <label htmlFor="global-query">
              Search stories, authors and ideas
            </label>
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
              <Button type="submit" variant="primaryInverse">
                <EditorialIcon name="search" size={20} /> Search
              </Button>
            </div>
          </form>
          {mode === "menu" && (
            <>
              <nav
                className="menu-art-grid"
                data-count={categories.length}
                aria-label="Editorial categories"
              >
                {categories.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="menu-art-link"
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.href ? "page" : undefined}
                  >
                    <Image
                      src={`/images/velvet/${categoryArt[item.name] || "living-line"}.webp`}
                      alt=""
                      fill
                      sizes="(max-width:760px) 80vw, 60vw"
                    />
                    <span>
                      <EditorialIcon name={iconForRoute(item.href)} size={28} />
                      {item.name}
                    </span>
                  </Link>
                ))}
              </nav>
              <nav className="menu-utilities" aria-label="Magazine menu">
                {utilities.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.href ? "page" : undefined}
                  >
                    <EditorialIcon name={iconForRoute(item.href)} />
                    {item.name === "Stories" ? "All stories" : item.name}
                  </Link>
                ))}
              </nav>
            </>
          )}
        </div>
      </NavigationDialog>
    </>
  );
}
