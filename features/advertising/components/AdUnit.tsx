"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Pause, Play } from "lucide-react";
import { turnAt, type AdSelection, type AdTurn } from "../lib/model";
import { Button } from "@/shared/components/ui";
import { useRotation } from "./useRotation";

const PageViewContext = createContext<
  (ReturnType<typeof useRotation> & { ids: Map<string, string> }) | null
>(null);
export function AdPageScope({
  children,
  plan,
}: {
  children: ReactNode;
  plan?: AdSelection;
}) {
  const clock = useRotation(
    plan?.turns.map((t) => t.campaign.data.rotationSeconds) ?? [],
    plan?.serverTime ?? 0,
  );
  // The event index deduplicates by page, creative, slot and event. Distinct
  // campaign scopes also handle two advertisers reusing the same asset.
  const [ids] = useState(
    () => new Map(plan?.turns.map((t) => [t.campaign.id, crypto.randomUUID()])),
  );
  return (
    <PageViewContext.Provider value={{ ...clock, ids }}>
      {children}
    </PageViewContext.Provider>
  );
}

const mobileQuery = "(max-width: 639px)";
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribe(change: () => void) {
  const queries = [matchMedia(mobileQuery), matchMedia(motionQuery)];
  queries.forEach((q) => q.addEventListener("change", change));
  return () => queries.forEach((q) => q.removeEventListener("change", change));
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
  const scope = useContext(PageViewContext);
  const index =
    scope?.index ??
    turnAt(
      ad.turns.map((t) => t.campaign.data.rotationSeconds),
      ad.serverTime,
    ).index;
  const turn = ad.turns[index] ?? ad.turns[0];
  const ru = locale === "ru";
  const mobile = useSyncExternalStore(
    subscribe,
    () => matchMedia(mobileQuery).matches,
    () => false,
  );
  const reduce = useSyncExternalStore(
    subscribe,
    () => matchMedia(motionQuery).matches,
    () => true,
  );
  const [animate, setAnimate] = useState<boolean | null>(null);
  const motion = (animate ?? !reduce) && !scope?.paused;
  const asset = mobile ? turn.mobile : turn.desktop;
  const c = turn.campaign.data;
  const label = c.paid
    ? ru
      ? "Реклама"
      : "Advertisement"
    : ru
      ? "Материал"
      : "Promotion";
  const pauseLabel = scope?.paused
    ? ru
      ? "Продолжить ротацию"
      : "Resume ad rotation"
    : ru
      ? "Приостановить ротацию"
      : "Pause ad rotation";
  return (
    <aside
      className={`ad-unit ad-${ad.slot === "top" ? "top" : "section"}`}
      data-ad-slot={ad.slot}
      data-campaign={turn.campaign.id}
      aria-label={label}
    >
      <div className="ad-label">
        <span>
          {label} · {c.advertiser}
          {preview ? (ru ? " · Предпросмотр" : " · Private preview") : ""}
        </span>
        {scope && ad.turns.length > 1 && (
          <Button
            size="icon"
            variant="ghost"
            aria-label={pauseLabel}
            title={pauseLabel}
            aria-pressed={scope.paused}
            onClick={scope.toggle}
          >
            {scope.paused ? <Play size={15} /> : <Pause size={15} />}
          </Button>
        )}
      </div>
      <Artwork
        key={turn.campaign.id + asset.id}
        turn={turn}
        mobile={mobile}
        motion={motion}
        pageView={preview ? undefined : scope?.ids.get(turn.campaign.id)}
        ru={ru}
      />
      {asset.kind === "animated" && !scope?.paused && (
        <Button size="sm" variant="text" onClick={() => setAnimate(!motion)}>
          {motion
            ? ru
              ? "Остановить анимацию"
              : "Pause animation"
            : ru
              ? "Включить анимацию"
              : "Play animation"}
        </Button>
      )}
    </aside>
  );
}

function Artwork({
  turn,
  mobile,
  motion,
  pageView,
  ru,
}: {
  turn: AdTurn;
  mobile: boolean;
  motion: boolean;
  pageView?: string;
  ru: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const sent = useRef(new Set<string>());
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const c = turn.campaign.data;
  const asset = mobile ? turn.mobile : turn.desktop;
  const src = (a: AdTurn["desktop"]) =>
    !motion && a.kind === "animated" ? a.fallbackUrl || a.url : a.url;
  const emit = useCallback(
    (event: string) => {
      if (
        !pageView ||
        !turn.token ||
        document.hidden ||
        sent.current.has(event)
      )
        return;
      sent.current.add(event);
      void fetch("/api/advertising/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: turn.token,
          pageView,
          creativeId: asset.id,
          event,
        }),
        keepalive: true,
      }).catch(() => {});
    },
    [asset.id, pageView, turn.token],
  );
  useEffect(() => {
    const img = root.current?.querySelector("img");
    if (img?.complete && img.currentSrc) {
      const frame = requestAnimationFrame(() => {
        setLoaded(img.naturalWidth > 0);
        setFailed(!img.naturalWidth);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, []);
  useEffect(() => {
    if (!loaded || failed || !pageView || !root.current) return;
    let timer: ReturnType<typeof setTimeout>;
    let ratio = 0;
    const check = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      if (ratio > 0) emit("delivered");
      if (ratio >= 0.5) timer = setTimeout(() => emit("viewable"), 1000);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        ratio = entry.intersectionRatio;
        check();
      },
      { threshold: [0, 0.001, 0.5] },
    );
    observer.observe(root.current);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [loaded, failed, pageView, emit]);
  return (
    <div className="ad-frame" ref={root}>
      <a
        href={c.destination}
        target="_blank"
        rel={c.paid ? "sponsored noopener noreferrer" : "noopener noreferrer"}
        onClick={() => emit("click")}
      >
        {failed ? (
          <span>
            {ru ? "Материал недоступен. " : "Creative unavailable. "}
            {c.cta} ↗
          </span>
        ) : (
          <picture>
            <source media={mobileQuery} srcSet={src(turn.mobile)} />
            <img
              src={src(turn.desktop)}
              alt={c.alt}
              width={turn.desktop.width}
              height={turn.desktop.height}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
            />
          </picture>
        )}
      </a>
    </div>
  );
}
