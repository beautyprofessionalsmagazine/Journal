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
import {
  rotationKey,
  turnAt,
  type AdSelection,
  type AdTurn,
} from "../lib/model";
import { Pause, Play } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { bannerStyle } from "../lib/banner-style";
import { useRotation } from "./useRotation";

const PageViewContext = createContext<
  (ReturnType<typeof useRotation> & { ids: Map<string, string> }) | null
>(null);
export function AdPageScope({
  children,
  plan,
  preview,
}: {
  children: ReactNode;
  plan?: AdSelection;
  preview?: boolean;
}) {
  const clock = useRotation(
    plan?.turns.map((t) => t.campaign.data.rotationSeconds) ?? [],
    plan?.serverTime ?? 0,
    !preview && plan
      ? rotationKey(plan.turns.map((t) => t.campaign))
      : undefined,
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
  const motion = !reduce && !scope?.paused;
  const asset = mobile ? turn.mobile : turn.desktop;
  const c = turn.campaign.data;
  const label = c.paid
    ? ru
      ? "Реклама"
      : "Advertisement"
    : ru
      ? "Материал"
      : "Promotion";
  const artwork = (
    <Artwork
      key={turn.campaign.id + asset.id}
      turn={turn}
      mobile={mobile}
      motion={motion}
      pageView={preview ? undefined : scope?.ids.get(turn.campaign.id)}
      ru={ru}
    />
  );
  if (ad.slot === "top") {
    return (
      <TopBanner
        turn={turn}
        label={label}
        motion={motion}
        control={!preview && scope && ad.turns.length > 1 && (
          <Button
            variant="ghost"
            size="icon"
            className="ad-rotation-control"
            aria-label={scope.paused
              ? ru ? "Продолжить ротацию" : "Resume ad rotation"
              : ru ? "Приостановить ротацию" : "Pause ad rotation"}
            aria-pressed={scope.paused}
            onClick={scope.toggle}
          >
            {scope.paused ? <Play size={14} /> : <Pause size={14} />}
          </Button>
        )}
      >
        {artwork}
      </TopBanner>
    );
  }
  return (
    <aside
      className="ad-unit ad-section"
      data-ad-slot={ad.slot}
      data-campaign={turn.campaign.id}
      aria-label={label}
    >
      {artwork}
    </aside>
  );
}

function TopBanner({
  turn, label, motion, control, children,
}: {
  turn: AdTurn;
  label: string;
  motion: boolean;
  control: ReactNode;
  children: ReactNode;
}) {
  const [current, setCurrent] = useState(turn);
  const [leaving, setLeaving] = useState<AdTurn | null>(null);
  // Only the incoming artwork owns a link, observer and event token.
  if (turn !== current) {
    setCurrent(turn);
    setLeaving(motion && current.campaign.id !== turn.campaign.id ? current : null);
  }
  if (!motion && leaving) setLeaving(null);

  return (
    <aside
      className="ad-unit ad-top"
      data-ad-slot="top"
      data-campaign={turn.campaign.id}
      data-rotating={leaving ? "" : undefined}
      aria-label={label}
      style={bannerStyle(turn)}
    >
      <p className="ad-disclosure">
        <span>{label}</span>
        <span className="ad-separator"> · </span>
        <span className="ad-advertiser">{turn.campaign.data.advertiser}</span>
        {control}
      </p>
      <div className="ad-artwork">
        {leaving && (
          <div
            key={leaving.campaign.id}
            className="ad-outgoing"
            style={bannerStyle(leaving)}
            onAnimationEnd={() => setLeaving(null)}
          >
            <CreativePicture turn={leaving} motion={motion} alt="" />
          </div>
        )}
        {children}
      </div>
    </aside>
  );
}

function CreativePicture({
  turn, motion, alt, onLoad, onError,
}: {
  turn: AdTurn;
  motion: boolean;
  alt: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  const src = (a: AdTurn["desktop"]) =>
    !motion && a.kind === "animated" ? a.fallbackUrl || a.url : a.url;
  return (
    <picture>
      <source media={mobileQuery} srcSet={src(turn.mobile)} />
      <img
        src={src(turn.desktop)}
        alt={alt}
        width={turn.desktop.width}
        height={turn.desktop.height}
        onLoad={onLoad}
        onError={onError}
      />
    </picture>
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
    <div className="ad-frame" ref={root} data-failed={failed || undefined}>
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
          <CreativePicture
            turn={turn}
            motion={motion}
            alt={c.alt}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        )}
      </a>
    </div>
  );
}
