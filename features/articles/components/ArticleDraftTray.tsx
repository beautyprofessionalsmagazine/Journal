"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, FileText } from "lucide-react";
export function ArticleDraftTray({
  drafts,
  count,
  label = "Черновики",
  recentLabel = "Последние черновики",
  resumeLabel = "Продолжить работу",
  allHref = "/admin/articles?status=draft",
}: {
  count: number;
  label?: string;
  recentLabel?: string;
  resumeLabel?: string;
  allHref?: string;
  drafts: {
    id: string;
    title: string;
    href: string;
    date: string;
    cover: ReactNode;
  }[];
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node))
        menu.current?.removeAttribute("open");
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  if (!drafts.length) return null;
  const latest = drafts[0];
  return (
    <div className="article-draft-tray" aria-label={label}>
      <div className="article-tray-label">
        <FileText size={14} aria-hidden="true" />
        {label} <span>{count}</span>
      </div>
      <div className="article-tray-row">
        <Link href={latest.href} className="article-tray-resume">
          {latest.cover}
          <span>
            <small>{resumeLabel}</small>
            <strong>{latest.title}</strong>
          </span>
        </Link>
        <details
          ref={menu}
          className="article-tray-menu"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              menu.current?.removeAttribute("open");
              menu.current?.querySelector("summary")?.focus();
            }
          }}
        >
          <summary>
            Все {count}
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <div className="article-tray-popup">
            <strong>{recentLabel}</strong>
            {drafts.map((a) => (
              <Link key={a.id} href={a.href}>
                {a.cover}
                <span>
                  <strong>{a.title}</strong>
                  <small>{a.date}</small>
                </span>
              </Link>
            ))}
            <Link href={allHref}>
              {label} ({count})
            </Link>
          </div>
        </details>
      </div>
    </div>
  );
}
