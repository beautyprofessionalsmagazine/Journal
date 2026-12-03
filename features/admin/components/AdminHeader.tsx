"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  FilePenLine,
  Image,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Newspaper,
  PanelsTopLeft,
  Plus,
  Search,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/shared/components/ui";
import { logoutAdminAction } from "../server/admin-auth-actions";
import {
  adminSections,
  sectionIsActive,
  workspaceActions,
  type WorkspaceAction,
} from "../lib/navigation";
const icons: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  articles: Newspaper,
  layout: PanelsTopLeft,
  editions: BookOpen,
  people: UsersRound,
  map: MapPin,
  advertising: Megaphone,
  analytics: ChartNoAxesColumnIncreasing,
  draft: FilePenLine,
  check: Check,
  plus: Plus,
  image: Image,
  calendar: CalendarDays,
};
function ActionLink({ action }: { action: WorkspaceAction }) {
  const Icon = icons[action.icon];
  return (
    <Link className="admin-menu-link" href={action.href}>
      <Icon size={17} aria-hidden="true" />
      {action.label}
    </Link>
  );
}
export function AdminHeader(props: {
  locale: "en" | "ru";
  context?: ReactNode;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  // A navigation also discards open disclosures and their timers.
  return (
    <HeaderContent
      key={`${pathname}?${search}`}
      {...props}
      pathname={pathname}
      search={search}
    />
  );
}
function HeaderContent({
  locale,
  context,
  pathname,
  search,
}: {
  locale: "en" | "ru";
  context?: ReactNode;
  pathname: string;
  search: string;
}) {
  const ru = locale === "ru";
  const [open, setOpen] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinned = useRef(false);
  const contextRow = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const current =
    adminSections.find((s) => sectionIsActive(pathname, s.href)) ||
    adminSections[0];
  const articles = workspaceActions(
    "articles",
    pathname === "/admin/articles" ? search : "",
    ru,
  );
  const ads = workspaceActions(
    "advertising",
    pathname === "/admin/advertising" ? search : "",
    ru,
  );
  const layouts = workspaceActions("layout", "", ru);
  const actions = [
    ...adminSections.map((s) => ({
      href: s.href,
      label: ru ? s.ru : s.label,
      icon: s.icon,
    })),
    ...articles,
    ...ads,
    ...layouts,
  ];
  const results = actions.filter((a) =>
    a.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  function clearTimer() {
    if (timer.current) clearTimeout(timer.current);
  }
  function close(restore = false) {
    clearTimer();
    if (restore && open)
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-disclosure="${open}"]`)
        ?.focus();
    pinned.current = false;
    setOpen(null);
  }
  function toggle(id: string) {
    clearTimer();
    if (open === id && pinned.current) close();
    else {
      pinned.current = true;
      setOpen(id);
    }
  }
  function hover(id: string) {
    clearTimer();
    if (!pinned.current) timer.current = setTimeout(() => setOpen(id), 140);
  }
  function leave() {
    clearTimer();
    if (!pinned.current) timer.current = setTimeout(() => setOpen(null), 180);
  }
  function launch() {
    close();
    setQuery("");
    setPalette(true);
  }
  useEffect(() => {
    const onClick = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        if (timer.current) clearTimeout(timer.current);
        pinned.current = false;
        setOpen(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        pinned.current = false;
        setOpen(null);
        setQuery("");
        setPalette(true);
      }
    };
    const onResize = () => {
      if (timer.current) clearTimeout(timer.current);
      pinned.current = false;
      setOpen(null);
    };
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("pointerdown", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  useEffect(() => {
    if (!palette) return;
    const node = dialog.current!;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    input.current?.focus();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [palette]);
  // Anchor subpages to their section; clamp the group before the right edge.
  useEffect(() => {
    const container = contextRow.current;
    const active = root.current?.querySelector<HTMLElement>(
      ".admin-ribbon-item.is-active",
    );
    const nav = container?.firstElementChild as HTMLElement | null;
    if (!container || !active || !nav) return;
    const align = () => {
      const box = container.getBoundingClientRect();
      const styles = getComputedStyle(container);
      const gutter = parseFloat(styles.paddingLeft);
      const available = box.width - gutter - parseFloat(styles.paddingRight);
      const offset = Math.max(
        0,
        Math.min(
          active.getBoundingClientRect().left - box.left - gutter,
          available - nav.scrollWidth,
        ),
      );
      container.style.setProperty("--subnav-offset", `${offset}px`);
    };
    const observer = new ResizeObserver(align);
    observer.observe(container);
    observer.observe(active);
    observer.observe(nav);
    align();
    return () => observer.disconnect();
  }, []);
  // Fixed popup geometry avoids clipping and keeps the last tile inside the viewport.
  useEffect(() => {
    if (!open) return;
    const unit = root.current?.querySelector<HTMLElement>(
      `[data-unit="${open}"]`,
    );
    const popup = unit?.querySelector<HTMLElement>(".admin-popup");
    if (!unit || !popup) return;
    const place = () => {
      const rect = unit.getBoundingClientRect();
      const height = Math.min(popup.scrollHeight, window.innerHeight - 24);
      popup.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - popup.offsetWidth - 12))}px`;
      const below = window.innerHeight - rect.bottom;
      const top =
        below < height && rect.top > below
          ? Math.max(12, rect.top - height)
          : rect.bottom;
      popup.style.top = `${top}px`;
      popup.style.maxHeight = `${window.innerHeight - top - 12}px`;
    };
    place();
    window.addEventListener("scroll", place, true);
    return () => window.removeEventListener("scroll", place, true);
  }, [open]);
  function disclosure(
    id: string,
    label: string,
    content: ReactNode,
    trigger: ReactNode,
    className = "",
    primary = false,
  ) {
    return (
      <div
        className={`admin-disclosure ${className}`}
        data-unit={id}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hover(id);
        }}
        onPointerLeave={leave}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) close();
        }}
      >
        <Button
          size={className === "admin-account" ? "icon" : "sm"}
          variant={primary ? "primary" : "tertiary"}
          aria-label={label}
          aria-expanded={open === id}
          aria-controls={`admin-popup-${id}`}
          data-disclosure={id}
          onClick={() => toggle(id)}
        >
          {trigger}
        </Button>
        {open === id && (
          <div className="admin-popup" id={`admin-popup-${id}`}>
            <div className="admin-popup-panel">{content}</div>
          </div>
        )}
      </div>
    );
  }
  return (
    <header
      ref={root}
      className="admin-appbar admin-visual-header"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          close(true);
        }
      }}
    >
      <div className="admin-container admin-masthead">
        <Link href="/admin" className="admin-brand">
          Beauty
        </Link>
        <div className="admin-workspace-breadcrumb">
          <span>{ru ? "Редакционная панель" : "Панель редакции"}</span>
          <span aria-hidden="true">/</span>
          <strong>{ru ? current.ru : current.label}</strong>
        </div>
        <div className="admin-header-tools">
          {disclosure(
            "workspace",
            ru ? "Разделы панели" : "Разделы панели",
            adminSections.map((s) => (
              <ActionLink
                key={s.href}
                action={{ ...s, label: ru ? s.ru : s.label }}
              />
            )),
            <Menu size={20} aria-hidden="true" />,
            "admin-workspace-switch",
          )}
          <div className="admin-command-launcher">
            <Button
              size="sm"
              variant="tertiary"
              className="admin-command-trigger"
              aria-keyshortcuts="Meta+K Control+K"
              aria-label={ru ? "Поиск по панели" : "Поиск по панели"}
              onClick={launch}
            >
              <Search size={17} aria-hidden="true" />
              <span>{ru ? "Поиск по панели" : "Поиск по панели"}</span>
            </Button>
            <kbd aria-hidden="true">⌘ K</kbd>
          </div>
          <form action={logoutAdminAction}>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Выйти"
              title="Выйти"
            >
              <LogOut size={17} />
            </Button>
          </form>
        </div>
      </div>
      <div className="admin-ribbon">
        <nav
          className="admin-container"
          aria-label={ru ? "Разделы панели" : "Разделы панели"}
        >
          <ul>
            {adminSections.map((s) => {
              const Icon = icons[s.icon];
              const shortcuts =
                s.icon === "articles"
                  ? articles
                  : s.icon === "advertising"
                    ? ads
                    : s.icon === "layout"
                      ? layouts
                      : [];
              const label = ru ? s.ru : s.label;
              return (
                <li
                  key={s.href}
                  className={`admin-ribbon-item ${sectionIsActive(pathname, s.href) ? "is-active" : ""}`}
                  data-unit={s.icon}
                  onPointerEnter={(e) => {
                    if (shortcuts.length && e.pointerType === "mouse")
                      hover(s.icon);
                  }}
                  onPointerLeave={leave}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) close();
                  }}
                >
                  <Link
                    href={s.href}
                    className="admin-ribbon-link"
                    aria-current={
                      sectionIsActive(pathname, s.href) ? "page" : undefined
                    }
                  >
                    <Icon size={21} strokeWidth={1.6} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                  {!!shortcuts.length && (
                    <>
                      <Button
                        className="admin-ribbon-disclosure"
                        variant="text"
                        size="icon"
                        aria-label={`${label}: ${ru ? "действия" : "shortcuts"}`}
                        aria-expanded={open === s.icon}
                        aria-controls={`admin-popup-${s.icon}`}
                        data-disclosure={s.icon}
                        onClick={() => toggle(s.icon)}
                      >
                        <ChevronDown size={14} aria-hidden="true" />
                      </Button>
                      {open === s.icon && (
                        <div
                          className="admin-popup"
                          id={`admin-popup-${s.icon}`}
                        >
                          <div className="admin-popup-panel">
                            <div className="admin-menu-priority">
                              {shortcuts
                                .filter(
                                  (a) =>
                                    a.icon === "plus" ||
                                    (s.icon === "layout" && a === shortcuts[0]),
                                )
                                .map((a) => (
                                  <ActionLink key={a.href} action={a} />
                                ))}
                            </div>
                            {shortcuts
                              .filter(
                                (a) =>
                                  a.icon !== "plus" &&
                                  !(s.icon === "layout" && a === shortcuts[0]),
                              )
                              .map((a) => (
                                <ActionLink key={a.href} action={a} />
                              ))}
                            {s.icon === "articles" && (
                              <ActionLink
                                action={{
                                  href: "/admin/articles/categories",
                                  label: "Категории",
                                  icon: "layout",
                                }}
                              />
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      {context && (
        <div className="admin-context-strip">
          <div
            ref={contextRow}
            className="admin-container admin-context-anchor"
          >
            {context}
          </div>
        </div>
      )}
      <dialog
        ref={dialog}
        className="admin-command-dialog"
        aria-label={ru ? "Поиск по панели" : "Поиск по панели"}
        onCancel={() => setPalette(false)}
        onClose={() => setPalette(false)}
        onKeyDown={(e) => {
          const links = Array.from(
            dialog.current!.querySelectorAll<HTMLAnchorElement>(
              ".admin-menu-link",
            ),
          );
          const index = links.indexOf(
            document.activeElement as HTMLAnchorElement,
          );
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next = index + (e.key === "ArrowDown" ? 1 : -1);
            if (next < 0) input.current?.focus();
            else links[Math.min(next, links.length - 1)]?.focus();
          }
          if (e.key === "Enter" && document.activeElement === input.current) {
            e.preventDefault();
            links[0]?.click();
          }
        }}
      >
        <div className="admin-command-input">
          <Search size={20} aria-hidden="true" />
          <input
            ref={input}
            aria-label={
              ru ? "Найти раздел или действие" : "Найти раздел или действие"
            }
            placeholder={
              ru ? "Найти раздел или действие…" : "Найти раздел или действие…"
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button
            size="icon"
            variant="text"
            aria-label={ru ? "Закрыть поиск" : "Закрыть поиск"}
            onClick={() => setPalette(false)}
          >
            <X size={20} />
          </Button>
        </div>
        <div
          className="admin-command-results"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a") && !e.defaultPrevented)
              setPalette(false);
          }}
        >
          {results.map((a, i) => (
            <ActionLink key={`${a.href}-${i}`} action={a} />
          ))}
          {!results.length && (
            <p role="status">
              {ru ? "Ничего не найдено" : "Ничего не найдено"}
            </p>
          )}
        </div>
        <p className="admin-command-hint">
          {ru
            ? "↑ ↓ Выбрать · Enter Открыть · Esc Закрыть"
            : "↑ ↓ Выбрать · Enter Открыть · Esc Закрыть"}
        </p>
      </dialog>
    </header>
  );
}
