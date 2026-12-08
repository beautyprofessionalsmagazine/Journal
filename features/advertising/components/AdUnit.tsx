/* eslint-disable @next/next/no-img-element -- Preserve validated animated originals and responsive picture sources. */
"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AdSelection } from "../lib/model";
import { Button } from "@/shared/components/ui";
const PageViewContext = createContext("");
export function AdPageScope({ children }: { children: ReactNode }) {
  const [id] = useState(() => crypto.randomUUID());
  return (
    <PageViewContext.Provider value={id}>{children}</PageViewContext.Provider>
  );
}
export function AdUnit({
  ad,
  preview = false,
  locale = "en",
}: {
  ad: AdSelection;
  preview?: boolean;
  locale?: "en" | "ru";
}) {
  const ru = preview && locale === "ru";
  const pageView = useContext(PageViewContext);
  const root = useRef<HTMLElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const sent = useRef(new Set<string>());
  const [motion, setMotion] = useState(false),
    [mobile, setMobile] = useState(false),
    [loaded, setLoaded] = useState(false),
    [failed, setFailed] = useState(false),
    [playing, setPlaying] = useState(false),
    [clock, setClock] = useState<Date | null>(null),
    [updates, setUpdates] = useState(true);
  const c = ad.campaign.data;
  const asset = c.format !== "video" && mobile && ad.mobile ? ad.mobile : ad.desktop;
  const expired = clock && c.endsAt && clock.getTime() >= Date.parse(c.endsAt);
  const emit = (event: string) => {
    if (
      preview ||
      !pageView ||
      !ad.token ||
      document.visibilityState !== "visible" ||
      sent.current.has(event)
    )
      return;
    sent.current.add(event);
    void fetch("/api/advertising/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: ad.token,
        pageView,
        creativeId: asset.id,
        event,
      }),
      keepalive: true,
    }).catch(() => {});
  };
  const emitRef = useRef(emit);
  useEffect(() => {
    emitRef.current = emit;
  });
  useEffect(() => {
    const narrow = matchMedia("(max-width: 639px)"),
      reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMobile(narrow.matches);
    const frame = requestAnimationFrame(() => {
      update();
      setMotion(!reduce.matches);
      const initialImage = root.current?.querySelector("img");
      // A cached failure can finish before React attaches onError. Recover the
      // same stable fallback as a failure received after hydration.
      if (initialImage?.complete && initialImage.currentSrc) {
        setLoaded(initialImage.naturalWidth > 0);
        setFailed(initialImage.naturalWidth === 0);
      }
    });
    const motionChange = () => {
      if (reduce.matches) setMotion(false);
    };
    narrow.addEventListener("change", update);
    reduce.addEventListener("change", motionChange);
    return () => {
      cancelAnimationFrame(frame);
      narrow.removeEventListener("change", update);
      reduce.removeEventListener("change", motionChange);
    };
  }, []);
  useEffect(() => {
    const currentVideo = video.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    let inView = false;
    const cancel = () => {
      clearTimeout(timer);
      timer = undefined;
    };
    const check = () => {
      cancel();
      if (inView && document.visibilityState === "visible" && loaded && !failed)
        emitRef.current("delivered");
      if (!visible || document.visibilityState !== "visible") {
        video.current?.pause();
        return;
      }
      if (loaded && !failed) {
        timer = setTimeout(
          () => emitRef.current("viewable"),
          c.format === "video" ? 2000 : 1000,
        );
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio > 0;
        visible = entry.intersectionRatio >= 0.5;
        check();
      },
      { threshold: [0, 0.5, 1] },
    );
    if (root.current) observer.observe(root.current);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancel();
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
      currentVideo?.pause();
    };
  }, [loaded, failed, c.format]);
  useEffect(() => {
    const tick = () => setClock(new Date());
    const frame = requestAnimationFrame(tick);
    const timer = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, []);
  const remaining =
    c.endsAt && clock
      ? Math.max(0, Math.ceil((Date.parse(c.endsAt) - clock.getTime()) / 1000))
      : null;
  const remainingText =
    remaining === null
      ? "—d —h —m"
      : `${Math.floor(remaining / 86400)}d ${String(Math.floor((remaining % 86400) / 3600)).padStart(2, "0")}h ${String(Math.floor((remaining % 3600) / 60)).padStart(2, "0")}m`;
  return (
    <aside
      ref={root}
      className={`ad-unit ad-${c.format}`}
      data-ad-slot={ad.slot}
      data-campaign={ad.campaign.id}
      aria-label={
        c.paid
          ? ru
            ? "Реклама"
            : "Advertisement"
          : ru
            ? "Материал"
            : "Promotion"
      }
    >
      <div className="ad-label">
        {c.paid
          ? ru
            ? "Реклама"
            : "Advertisement"
          : ru
            ? "Материал"
            : "Promotion"}{" "}
        · {c.advertiser}
        {preview ? (ru ? " · Предпросмотр" : " · Private preview") : ""}
      </div>
      <div className="ad-frame">
        {expired ? (
          <p>{ru ? "Кампания завершена." : "This promotion has ended."}</p>
        ) : failed ? (
          <p>
            {ru ? "Материал недоступен. " : "Creative unavailable. "}
            <a
              href={c.destination}
              rel={
                c.paid ? "sponsored noopener noreferrer" : "noopener noreferrer"
              }
              target="_blank"
              onClick={() => emit("click")}
            >
              {c.cta} ↗
            </a>
          </p>
        ) : c.format === "video" ? (
          <div className="ad-video-frame">
            {!playing ? (
              <button
                type="button"
                className="ad-play"
                onClick={() => {
                  setPlaying(true);
                  emit("play");
                }}
                aria-label={`${ru ? "Смотреть видео" : "Play video from"} ${c.advertiser}`}
              >
                <img
                  alt={c.alt}
                  src={ad.poster?.url}
                  onLoad={() => setLoaded(true)}
                  onError={() => setFailed(true)}
                />
                <span>{ru ? "Смотреть видео" : "Play video"}</span>
              </button>
            ) : (
              <video
                ref={video}
                controls
                autoPlay
                playsInline
                preload="none"
                poster={ad.poster?.url}
                onLoadedData={() => setLoaded(true)}
                onPlay={() => emit("play")}
                onEnded={() => emit("complete")}
                onError={() => setFailed(true)}
              >
                <source src={asset.url} type={asset.mime} />
                {ad.captions && (
                  <track
                    kind="captions"
                    src={ad.captions.url}
                    srcLang="en"
                    label={ru ? "Английский" : "English"}
                    default
                  />
                )}
              </video>
            )}
          </div>
        ) : (
          <a
            href={c.destination}
            target="_blank"
            rel={
              c.paid ? "sponsored noopener noreferrer" : "noopener noreferrer"
            }
            onClick={() => emit("click")}
          >
            <picture>
              {ad.mobile && (
                <source
                  media="(max-width: 639px)"
                  srcSet={
                    !motion && ad.mobile.kind === "animated"
                      ? ad.mobile.fallbackUrl || ad.mobile.url
                      : ad.mobile.url
                  }
                />
              )}
              <img
                src={
                  !motion && ad.desktop.kind === "animated"
                    ? ad.desktop.fallbackUrl || ad.desktop.url
                    : ad.desktop.url
                }
                alt={c.alt}
                width={ad.desktop.width}
                height={ad.desktop.height}
                loading={c.format === "top" ? "eager" : "lazy"}
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
              />
            </picture>
          </a>
        )}
      </div>
      {(ad.desktop.kind === "animated" || ad.mobile?.kind === "animated") &&
        !expired && (
          <Button size="sm" variant="text" onClick={() => setMotion(!motion)}>
            {motion
              ? ru
                ? "Остановить анимацию"
                : "Pause animation"
              : ru
                ? "Включить анимацию"
                : "Play animation"}
          </Button>
        )}
      {c.format === "video" && !expired && (
        <a
          className="ad-cta"
          href={c.destination}
          target="_blank"
          rel={c.paid ? "sponsored noopener noreferrer" : "noopener noreferrer"}
          onClick={() => emit("click")}
        >
          {c.cta} ↗
        </a>
      )}
      {c.transcript && c.format === "video" && (
        <details className="ad-transcript">
          <summary>{ru ? "Расшифровка видео" : "Video transcript"}</summary>
          <p>{c.transcript}</p>
        </details>
      )}
      {c.countdown && c.endsAt && (
        <div className="ad-countdown">
          {
            <span
              style={{ visibility: updates ? "visible" : "hidden" }}
              aria-hidden={!updates}
            >
              {ru ? "Окончание " : "Ends "}
              {new Date(c.endsAt).toLocaleString(ru ? "ru-RU" : "en-US", {
                timeZone: "UTC",
              })}{" "}
              UTC ·{" "}
              <span className="inline-block min-w-[16ch] tabular-nums">
                {remainingText}
              </span>
            </span>
          }
          <Button size="sm" variant="text" onClick={() => setUpdates(!updates)}>
            {updates
              ? ru
                ? "Скрыть отсчёт"
                : "Hide countdown"
              : ru
                ? "Показать отсчёт"
                : "Show countdown"}
          </Button>
        </div>
      )}
    </aside>
  );
}
