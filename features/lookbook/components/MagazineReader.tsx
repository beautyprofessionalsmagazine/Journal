"use client";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Button, ButtonLink } from "@/shared/components/ui/Button";
import {
  EditorialIcon,
  type EditorialIconName,
} from "@/shared/components/public/EditorialIcon";
import { lockBodyScroll } from "@/shared/lib/body-scroll-lock";
import { pdfCopy, type PdfLocale } from "../lib/pdf-copy";
import { magazineSpreads } from "../lib/spreads";
import { usePdfDocument } from "./usePdfDocument";
import { useThumbnail, useMagazinePages } from "./useMagazinePages";
import { useMagazineGestures } from "./useMagazineGestures";

type Props = {
  locale: PdfLocale;
  fileName: string;
  src: string;
  title: string;
  fileSize?: number;
  coverUrl?: string;
  className?: string;
  isDialog?: boolean;
  permalink?: boolean;
};

function Page({
  canvas,
  label,
  className,
  onClick,
}: {
  canvas?: HTMLCanvasElement;
  label: string;
  className: string;
  onClick?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = host.current!;
    if (canvas) node.replaceChildren(canvas);
    return () => {
      if (canvas?.parentNode === node) canvas.remove();
    };
  }, [canvas]);
  return (
    <div
      ref={host}
      className={className}
      role="img"
      aria-label={label}
      onClick={onClick}
    />
  );
}

function Thumbnail({
  pdf,
  n,
  cover,
}: {
  pdf: PDFDocumentProxy;
  n: number;
  cover?: string;
}) {
  const ref = useThumbnail(pdf, n, cover);
  return <span ref={ref} />;
}

export function MagazineReader(props: Props) {
  return <Reader key={props.src + ":" + props.coverUrl} {...props} />;
}

function Reader({
  src,
  fileName,
  title,
  locale,
  fileSize,
  coverUrl,
  className = "",
  isDialog,
  permalink,
}: Props) {
  const { document: pdf, status } = usePdfDocument(src, fileSize);
  const copy = pdfCopy[locale],
    ru = locale === "ru";
  const total = pdf?.numPages ?? 0;
  const spreads = useMemo(() => magazineSpreads(total), [total]);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<number | null>(null);
  const [panel, setPanel] = useState<"contents" | "thumbs" | null>(null);
  const [chapters, setChapters] = useState<{ title: string; page: number }[]>(
    [],
  );
  const [full, setFull] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const wrapper = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, dpr: 1 });
  const index = Math.max(
    0,
    spreads.findIndex((s) => s.includes(page)),
  );
  const current = spreads[index] ?? [null, 1];
  const numbers = [current, spreads[index + 1], spreads[index - 1]]
    .flat()
    .filter(Boolean)
    .join(",");
  const busy = target !== null;
  function turn(dir: number) {
    const next = spreads[index + dir];
    if (!busy && next) setTarget(index + dir);
  }
  const { view, resolution, zoom, click } = useMagazineGestures(
    stage,
    turn,
    busy,
  );
  const { width, height, dpr } = size;
  const base = Math.max(1, Math.floor((width - (width < 800 ? 24 : 128)) / 2));
  const { pages, failed } = useMagazinePages(
    pdf,
    total ? numbers : "",
    width
      ? Math.ceil(
          Math.min(base, Math.max(height, base / 2)) *
            Math.max(1.5, dpr) *
            resolution,
        )
      : 0,
    coverUrl,
  );
  const ready = (i: number) => spreads[i]?.every((n) => !n || pages.has(n));
  const turning = target !== null && ready(index) && ready(target);
  const next = turning ? spreads[target] : current;
  const forward = target !== null && target > index;
  const [left, right] = turning
    ? forward
      ? [current[0], next[1]]
      : [next[0], current[1]]
    : current;
  const front = forward ? current[1] : current[0],
    back = forward ? next[0] : next[1];
  const ratio =
    Math.max(...current.map((n) => (n ? pages.get(n)?.ratio || 0 : 0))) ||
    Math.SQRT2;
  const pw = Math.max(1, Math.min(base, Math.floor((height - 56) / ratio)));
  const shift = (i: number) =>
    i === 0 ? "-25%" : i === spreads.length - 1 ? "25%" : "0%";
  const first = index === 0,
    last = index >= spreads.length - 1;
  function jump(n: number) {
    if (!busy && total && Number.isFinite(n))
      setPage(Math.min(total, Math.max(1, Math.round(n))));
  }
  useEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(() =>
      setSize({
        width: el.clientWidth,
        height: el.clientHeight,
        dpr: window.devicePixelRatio,
      }),
    );
    observer.observe(el);
    const change = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", change);
    return () => {
      observer.disconnect();
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);
  useEffect(() => {
    if (!overlay) return;
    const el = wrapper.current!;
    el.close();
    el.showModal();
    const release = lockBodyScroll(document.body);
    const button = el.querySelector<HTMLButtonElement>("[data-fullscreen]");
    button?.focus();
    return () => {
      el.close();
      el.show();
      release();
      button?.focus({ preventScroll: true });
    };
  }, [overlay]);
  async function fullscreen(event: React.MouseEvent<HTMLButtonElement>) {
    if (overlay) return setOverlay(false);
    try {
      if (full) await document.exitFullscreen();
      else await event.currentTarget.closest(".salon")!.requestFullscreen();
    } catch {
      setOverlay(true);
    }
  }
  useEffect(() => {
    if (!pdf) return;
    let disposed = false;
    async function readOutline(doc: PDFDocumentProxy) {
      const outline = await doc.getOutline();
      const items = [];
      for (const item of outline ?? []) {
        if (disposed) return;
        const dest =
          typeof item.dest === "string"
            ? await doc.getDestination(item.dest)
            : item.dest;
        if (!dest) continue;
        const i =
          typeof dest[0] === "number"
            ? dest[0]
            : await doc.getPageIndex(dest[0]);
        if (i >= 0 && i < doc.numPages)
          items.push({ title: item.title, page: i + 1 });
      }
      if (!disposed) setChapters(items);
    }
    void readOutline(pdf).catch(() => {});
    return () => {
      disposed = true;
    };
  }, [pdf]);
  const [linked, setLinked] = useState(false);
  useEffect(() => {
    if (!permalink || !total) return;
    const read = () => {
      const n = Number(/^#page=(\d+)$/.exec(location.hash)?.[1]) || 1;
      setPage(Math.min(total, n));
      setLinked(true);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [permalink, total]);
  useEffect(() => {
    if (linked) history.replaceState(history.state, "", "#page=" + page);
  }, [linked, page]);
  useEffect(() => {
    if (!turning || target === null) return;
    const i = target;
    const timer = setTimeout(
      () => {
        setPage(spreads[i][0] ?? spreads[i][1]!);
        setTarget(null);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1010,
    );
    return () => clearTimeout(timer);
  }, [turning, target, spreads]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        !total ||
        e.repeat
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest("input,select,textarea,[contenteditable=true]")
      )
        return;
      const modal = document.querySelector("dialog:modal");
      if (modal && !modal.contains(root.current)) return;
      if (e.key === "ArrowRight") turn(1);
      else if (e.key === "ArrowLeft") turn(-1);
      else if (e.key === "Home") jump(1);
      else if (e.key === "End") jump(total);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useLayoutEffect(() => {
    const selected = root.current?.querySelector<HTMLElement>(
      ".salon-thumbs [aria-current=true]",
    );
    if (selected && selected.parentElement)
      selected.parentElement.scrollLeft =
        selected.offsetLeft -
        selected.parentElement.clientWidth / 2 +
        selected.offsetWidth / 2;
  }, [panel, index]);
  function icon(
    name: EditorialIconName,
    label: string,
    action: React.MouseEventHandler<HTMLButtonElement>,
    disabled = false,
    cls = "",
    pressed?: boolean,
  ) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={"salon-tool " + cls}
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={action}
        data-fullscreen={
          name === "expand" || name === "collapse" ? true : undefined
        }
      >
        <EditorialIcon name={name} size={20} />
      </Button>
    );
  }
  const face = (n: number | null, cls: string, dir?: number) =>
    n ? (
      <Page
        key={cls}
        canvas={pages.get(n)?.canvas}
        label={copy.page(title, n)}
        className={cls}
        onClick={dir ? () => click(dir) : undefined}
      />
    ) : null;
  const error =
    status === "error" ||
    (failed && !ready(index)) ||
    (failed && target !== null && !ready(target));
  const label = current.filter(Boolean).join("–");
  return (
    <dialog
      ref={wrapper}
      open
      className={"salon-frame " + className}
      role="region"
      aria-label={copy.reader(title)}
      onCancel={(e) => {
        e.preventDefault();
        setOverlay(false);
      }}
    >
      <section
        ref={root}
        className="salon"
        data-full={full || overlay || isDialog}
        data-page={page}
      >
        <div className="salon-bar">
          <div className="salon-issue">
            <span>
              Velve<i>t</i>
            </span>
            <div>
              <strong>{title}</strong>
              <small>{total ? total + (ru ? " стр." : " pages") : "PDF"}</small>
            </div>
          </div>
          <div className="salon-tools">
            {!!chapters.length &&
              icon(
                "menu",
                ru ? "Содержание" : "Contents",
                () => setPanel(panel === "contents" ? null : "contents"),
                false,
                "",
                panel === "contents",
              )}
            {icon(
              "grid",
              ru ? "Миниатюры" : "Thumbnails",
              () => setPanel(panel === "thumbs" ? null : "thumbs"),
              !total,
              "",
              panel === "thumbs",
            )}
            {icon(
              "minus",
              copy.zoomOut,
              () => zoom(view.scale - 0.25),
              busy || view.scale <= 1,
            )}
            <span>{Math.round(view.scale * 100)}%</span>
            {icon(
              "plus",
              copy.zoomIn,
              () => zoom(view.scale + 0.25),
              busy || view.scale >= 4,
            )}
            {icon(
              full || overlay ? "collapse" : "expand",
              full || overlay
                ? ru
                  ? "Свернуть"
                  : "Exit fullscreen"
                : copy.fullScreen,
              fullscreen,
            )}
            <ButtonLink
              className="salon-tool"
              size="icon"
              variant="ghost"
              href={src}
              prefetch={false}
              download={fileName}
              target="_blank"
              rel="noreferrer"
              title={copy.download(fileName)}
              aria-label={copy.download(fileName)}
            >
              <EditorialIcon name="download" size={20} />
            </ButtonLink>
          </div>
        </div>
        <div className="salon-stage" ref={stage} data-zoomed={view.scale > 1}>
          {error ? (
            <div className="salon-message" role="alert">
              {status === "error" ? copy.loadError : copy.renderError}{" "}
              {status === "error" ? copy.loadRecovery : copy.renderRecovery}{" "}
              <a href={src} target="_blank" rel="noreferrer">
                {copy.original}
              </a>
            </div>
          ) : !ready(index) ? (
            <div className="salon-message" role="status">
              {copy.loading(title)}
            </div>
          ) : (
            <>
              <div
                style={{
                  transform:
                    "translate(" +
                    view.x +
                    "px," +
                    view.y +
                    "px) scale(" +
                    view.scale +
                    ")",
                }}
              >
                <div
                  className="salon-book"
                  data-closed={!turning && (first || last)}
                  data-back={last}
                  data-turn={!!turning}
                  style={
                    {
                      width: pw * 2,
                      height: Math.round(pw * ratio),
                      "--from": shift(index),
                      "--to": shift(turning ? target : index),
                    } as CSSProperties
                  }
                >
                  {face(left, "paper left", -1)}
                  {face(right, "paper right", 1)}
                  {turning && (
                    <div
                      className={"leaf " + (forward ? "forward" : "backward")}
                    >
                      {face(front, "face")}
                      {face(back, "face reverse")}
                    </div>
                  )}
                </div>
              </div>
              {!turning && view.scale === 1 && (
                <>
                  {first && total > 1 && (
                    <div className="salon-prompt">
                      {ru ? "Открыть выпуск" : "Open the issue"} ↗
                    </div>
                  )}
                  <div className="salon-note">
                    {first
                      ? ru
                        ? "Обложка"
                        : "Front cover · click to open"
                      : last
                        ? ru
                          ? "Задняя обложка"
                          : "Back cover · turn back"
                        : (ru ? "Страницы " : "Pages ") +
                          label +
                          (ru ? "" : " · turn to continue")}
                  </div>
                </>
              )}
            </>
          )}
          {icon(
            "left",
            copy.previousSpread,
            () => turn(-1),
            first || busy,
            "edge prev",
          )}
          {icon(
            "right",
            copy.nextSpread,
            () => turn(1),
            last || busy,
            "edge next",
          )}
          {panel === "contents" && (
            <div className="salon-contents">
              {chapters.map((c) => (
                <Button
                  variant="ghost"
                  key={c.page + c.title}
                  onClick={() => {
                    jump(c.page);
                    setPanel(null);
                  }}
                >
                  {c.title} · {c.page}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="salon-bottom">
          <label>
            <input
              type="number"
              key={page}
              min={1}
              max={total || 1}
              defaultValue={page}
              aria-label={ru ? "Страница" : "Page"}
              onBlur={(e) => {
                jump(e.target.valueAsNumber);
                e.target.value = String(page);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
            {current[1] && current[0] && page === current[0]
              ? "–" + current[1]
              : ""}{" "}
            / {total || "…"}
          </label>
          <div className="salon-nav">
            {icon(
              "first",
              ru ? "В начало" : "First page",
              () => jump(1),
              first || busy,
            )}
            {icon("left", copy.previousSpread, () => turn(-1), first || busy)}
            {icon("right", copy.nextSpread, () => turn(1), last || busy)}
            {icon(
              "last",
              ru ? "В конец" : "Last page",
              () => jump(total),
              last || busy,
            )}
          </div>
          <label className="salon-progress">
            <input
              type="range"
              min="1"
              max={total || 1}
              value={page}
              disabled={busy}
              aria-label={ru ? "Прогресс" : "Reading progress"}
              onChange={(e) => jump(e.target.valueAsNumber)}
            />
            <span>
              {Math.round(((page - 1) * 100) / Math.max(total - 1, 1))}%
            </span>
          </label>
          <span className="sr-only" aria-live="polite">
            {total
              ? copy.pages(
                  current[0] || 1,
                  current[0] ? current[1] : null,
                  total,
                )
              : ""}
          </span>
        </div>
        {panel === "thumbs" && pdf && (
          <div className="salon-thumbs">
            {spreads.map((s, i) => (
              <Button
                variant="ghost"
                aria-current={index === i}
                key={i}
                onClick={() => jump(s[0] ?? s[1]!)}
              >
                <span>
                  {s.map(
                    (n) =>
                      n && (
                        <Thumbnail key={n} pdf={pdf} n={n} cover={coverUrl} />
                      ),
                  )}
                </span>
                {s.filter(Boolean).join("–")}
              </Button>
            ))}
          </div>
        )}
      </section>
    </dialog>
  );
}
