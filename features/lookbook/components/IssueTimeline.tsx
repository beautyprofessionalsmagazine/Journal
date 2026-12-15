"use client";
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/shared/components/ui";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { getLookbookIssueLabel, LOOKBOOK_MONTHS } from "../lib/lookbook-issue";
import { timeline } from "../lib/timeline";
import { getLookbookEditionPath } from "../seo/lookbook-seo";
import type { Lookbook } from "../types/lookbook";
import { PdfCover } from "./PdfViewer";

export function IssueTimeline({
  issues,
  selected,
}: {
  issues: Lookbook[];
  selected: string;
}) {
  const track = useRef<HTMLOListElement>(null);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const el = track.current!;
    function measure() {
      const slot = el.querySelector<HTMLElement>(
        "[aria-current=page]",
      )?.parentElement;
      setOverflow(el.scrollWidth > el.clientWidth + 1);
      if (slot)
        el.scrollLeft =
          slot.offsetLeft + (slot.offsetWidth - el.clientWidth) / 2;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [selected, issues]);
  function scroll(dir: number) {
    const el = track.current!;
    el.scrollBy({
      left: dir * el.clientWidth * 0.7,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const first = issues.at(-1)!.issueYear,
    last = issues[0].issueYear;
  return (
    <>
      <div className="r1-top">
        <div className="row site-container">
          <div>
            <p className="kicker">
              {first}
              {first !== last && "–" + last} · {issues.length}{" "}
              {issues.length === 1 ? "issue" : "issues"}
            </p>
            <h1>Lookbook</h1>
          </div>
          <div className="r1-ctl" hidden={!overflow}>
            <span className="hint">Scroll the timeline</span>
            {[-1, 1].map((dir) => (
              <Button
                key={dir}
                variant="icon"
                aria-label={dir < 0 ? "Earlier issues" : "Later issues"}
                onClick={() => scroll(dir)}
              >
                <EditorialIcon name={dir < 0 ? "left" : "right"} />
              </Button>
            ))}
          </div>
        </div>
      </div>
      <nav aria-label="Issue timeline" className="r1-track-wrap">
        <ol ref={track} className="r1-track">
          {timeline(issues).map(({ month, issue, double }, i) => {
            const name = LOOKBOOK_MONTHS[month % 12],
              year = Math.floor(month / 12),
              active = issue?.id === selected;
            return (
              <li
                key={issue?.id ?? month}
                className={
                  "r1-slot " + (!issue ? "empty" : double ? "span2" : "")
                }
                aria-hidden={!issue || undefined}
              >
                {issue ? (
                  <Link
                    aria-label={
                      getLookbookIssueLabel(issue) +
                      (issue.id === issues[0].id ? ", latest" : "")
                    }
                    href={getLookbookEditionPath(issue)}
                    aria-current={active ? "page" : undefined}
                  >
                    <PdfCover
                      className="cover"
                      locale="en"
                      eager={active}
                      title={getLookbookIssueLabel(issue)}
                      src={issue.fileUrl}
                      fileSize={issue.fileSize}
                      coverUrl={issue.coverUrl}
                    />
                  </Link>
                ) : (
                  <span className="gap" />
                )}
                {double ? (
                  <span className="ticks">
                    <span className="tick" />
                    <span className="tick" />
                  </span>
                ) : (
                  <span className="tick" />
                )}
                <span className="m">
                  {name.slice(0, issue ? 3 : 1)}
                  {double &&
                    "–" + LOOKBOOK_MONTHS[(month + 1) % 12].slice(0, 3)}
                  {(!i || month % 12 === 0) && <b>{year}</b>}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

export function CopyPage({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    const n = Number(/^#page=(\d+)$/.exec(location.hash)?.[1]);
    const url =
      new URL(path, location.origin).href + (n > 1 ? "#page=" + n : "");
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage(n > 1 ? "Link to page " + n + " copied" : "Link copied");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setMessage("Could not copy link");
    }
  }
  return (
    <>
      <Button
        variant="icon"
        aria-label="Copy link to current page"
        onClick={share}
        onBlur={() => setMessage("")}
      >
        <EditorialIcon name="copy" />
      </Button>
      <span role="status">{message}</span>
    </>
  );
}
