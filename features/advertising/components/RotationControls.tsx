/* eslint-disable @next/next/no-img-element -- Validated campaign thumbnails. */
"use client";
import { Fragment, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleDashed,
  ImagePlus,
  Monitor,
  Pause,
  Play,
  Radio,
  Repeat,
  Smartphone,
  Timer,
} from "lucide-react";
import { Button, Pill } from "@/shared/components/ui";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { statusLabels, campaignStatusTone } from "../lib/labels";
import {
  banners,
  dimensions,
  fits,
  loopSeconds,
  requirements,
  type Asset,
  type Campaign,
  type CampaignInput,
} from "../lib/model";
import type { useRotation } from "./useRotation";
export type Clock = ReturnType<typeof useRotation>;
export function Status({ state }: { state: Campaign["state"] }) {
  return (
    <Pill
      tone={campaignStatusTone(state)}
      className={
        state === "active"
          ? "status rot"
          : state === "paused"
            ? "status ready"
            : ""
      }
    >
      {statusLabels[state]}
    </Pill>
  );
}
export function Duration({
  value,
  change,
  disabled,
}: {
  value: number;
  change: (value: number) => void;
  disabled?: boolean;
}) {
  const [input, setInput] = useState<string | null>(null);
  function commit() {
    if (input === null) return;
    const seconds = Math.max(
      10,
      Math.min(60, Math.round(Number(input || value))),
    );
    setInput(null);
    if (seconds !== value) change(seconds);
  }
  return (
    <div className="stack tight">
      <div className="field-top">
        <Timer size={16} />
        <span className="label">Время показа</span>
        <HelpPopover title="Время показа">
          Сколько секунд реклама остаётся во всех баннерах до автоматической
          смены.
        </HelpPopover>
      </div>
      <div className="dur">
        {[15, 20, 25, 30].map((n) => (
          <Button
            variant="pill"
            size="sm"
            className="chip"
            key={n}
            aria-pressed={n === value}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setInput(null);
              if (value !== n) change(n);
            }}
          >
            {n} сек
          </Button>
        ))}
        <label className="dur-own">
          <input
            type="number"
            className="input"
            min="10"
            max="60"
            value={input ?? value}
            disabled={disabled}
            aria-label="Своё время показа, секунд"
            aria-describedby="duration-note"
            onChange={(e) => setInput(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          />
          <span className="meta">сек</span>
        </label>
      </div>
      <span className="meta" id="duration-note">
        От 10 до 60 сек
      </span>
    </div>
  );
}
export function Thumb({
  data,
  assets,
  strip = false,
}: {
  data: CampaignInput;
  assets: Asset[];
  strip?: boolean;
}) {
  const asset =
    assets.find((a) => a.id === data.desktopAssetId) ??
    assets.find((a) => a.id === data.wideAssetId);
  return asset && ["static", "animated"].includes(asset.kind) ? (
    <img
      className={strip ? undefined : "thumb"}
      src={asset.fallbackUrl || asset.url}
      alt=""
    />
  ) : (
    <span className={strip ? "ph" : "thumb grid place-items-center"}>
      <ImagePlus size={16} />
    </span>
  );
}
export function Segments({ loop, me }: { loop: Campaign[]; me?: string }) {
  const total = loopSeconds(loop);
  return total ? (
    <div className="rot-seg">
      <div
        className="segbar"
        role="img"
        aria-label={loop
          .map((c) => c.data.name + " " + c.data.rotationSeconds + " сек")
          .join(", ")}
      >
        {loop.map(({ id, data }, i) => (
          <span
            key={id}
            className={me === id ? "me" : "s" + (i % 4)}
            style={{ flex: data.rotationSeconds }}
            title={data.name + " · " + data.rotationSeconds + " сек"}
          >
            {data.rotationSeconds} с
          </span>
        ))}
      </div>
      <div className="row spread meta">
        <span>0 сек</span>
        <span>{total} сек — и снова</span>
      </div>
    </div>
  ) : null;
}
export function Loop({
  loop,
  assets,
  clock,
  selected,
  select,
  me,
}: {
  loop: Campaign[];
  assets: Asset[];
  clock?: Clock;
  selected?: string;
  select?: (id: string) => void;
  me?: string;
}) {
  if (!loop.length)
    return (
      <div className="rot-empty">
        В ротации нет кампаний — баннеры на сайте пустые
      </div>
    );
  return (
    <div className="rot-loop" aria-label="Порядок ротации">
      {loop.map(({ id, data }, i) => {
        const current = clock?.index === i;
        const inner = (
          <>
            <Thumb data={data} assets={assets} strip />
            <span className="nm">{data.name || "Эта кампания"}</span>
            <span className="row spread">
              <span className="tag">
                <Timer size={11} />
                {data.rotationSeconds} сек
              </span>
              {current ? (
                <span className="now-dot">
                  <Radio size={12} />
                  сейчас
                </span>
              ) : me === id ? (
                <span className="now-dot">эта</span>
              ) : null}
            </span>
            {current && (
              <span className="bar done" data-prog="">
                <i style={{ width: clock.progress * 100 + "%" }} />
              </span>
            )}
          </>
        );
        return (
          <Fragment key={id}>
            {i !== 0 && (
              <span className="rot-sep">
                <ChevronRight size={16} />
              </span>
            )}
            {select ? (
              <button
                type="button"
                className={"rot-item" + (current ? " cur" : "")}
                aria-current={id === selected}
                onClick={() => select(id)}
              >
                {inner}
              </button>
            ) : (
              <div className={"rot-item" + (me === id ? " me" : "")}>
                {inner}
              </div>
            )}
          </Fragment>
        );
      })}
      <span className="rot-back">
        <Repeat size={18} />
        снова
        <br />с начала
      </span>
    </div>
  );
}
export function Devices({
  mobile,
  setMobile,
}: {
  mobile: boolean;
  setMobile: (v: boolean) => void;
}) {
  return (
    <div className="seg" role="group" aria-label="Устройство">
      <Button
        variant="ghost"
        aria-pressed={!mobile}
        onClick={() => setMobile(false)}
      >
        <Monitor size={15} />
        ПК
      </Button>
      <Button
        variant="ghost"
        aria-pressed={mobile}
        onClick={() => setMobile(true)}
      >
        <Smartphone size={15} />
        Телефон
      </Button>
    </div>
  );
}
export function Diagram({
  data,
  assets,
  mobile = false,
  big = false,
  clock,
  count,
  slots = ["top", "section", "article"],
}: {
  data: CampaignInput;
  assets: Asset[];
  mobile?: boolean;
  big?: boolean;
  clock?: Clock;
  count?: number;
  slots?: string[];
}) {
  function banner(slot: string, i: number) {
    if (!slots.includes(slot)) return null;
    const spec = banners[mobile ? 2 : i === 0 ? 0 : 1],
      asset = assets.find((a) => a.id === data[spec.key]);
    const [w, h] = spec.sizes[0];
    const aspectRatio =
      fits(asset, spec) && asset
        ? asset.width + "/" + asset.height
        : w + "/" + h;
    return (
      <div className="banner">
        {clock && i === 0 && (
          <button
            type="button"
            className="b-pause"
            aria-pressed={clock.paused}
            aria-label={
              clock.paused ? "Продолжить смену рекламы" : "Пауза смены рекламы"
            }
            onClick={clock.toggle}
          >
            {clock.paused ? <Play size={12} /> : <Pause size={12} />}
          </button>
        )}
        <span className="pv-label">
          {data.paid ? "Реклама" : "Материал"} ·{" "}
          {data.advertiser || "Рекламодатель"}
        </span>
        {asset && ["static", "animated"].includes(asset.kind) ? (
          <img
            src={asset.fallbackUrl || asset.url}
            className={fits(asset, spec) ? "" : "bad"}
            style={{ aspectRatio }}
            alt={data.alt}
          />
        ) : (
          <span className="pv-empty" style={{ aspectRatio }}>
            <ImagePlus size={14} />
            {w}×{h}
          </span>
        )}
        {clock ? (
          <span
            className="b-prog"
            style={{ "--p": clock.progress * 100 } as CSSProperties}
          />
        ) : (
          <span className="b-tag">
            {mobile ? i + 1 : ["Над шапкой", "Между разделами", "В статье"][i]}
          </span>
        )}
      </div>
    );
  }
  const lines = (
    <div className="s-lines">
      <i style={{ width: "96%" }} />
      <i style={{ width: "88%" }} />
      {!mobile && <i />}
    </div>
  );
  return (
    <div
      className={
        "site " + (mobile ? "mobile" : "desktop") + (big ? " big" : "")
      }
    >
      <div className="site-bar">
        <i />
        <i />
        <i />
        <span>beauty · {mobile ? "телефон" : "ПК"} · все страницы</span>
        {clock && (
          <span className="b-count">
            {clock.index + 1} / {count}
          </span>
        )}
      </div>
      <div className="site-page">
        {banner("top", 0)}
        <div className="s-head" />
        <div className="s-hero" />
        {mobile && lines}
        {banner("section", 1)}
        <div className="s-cards">
          <i />
          <i />
          {!mobile && <i />}
        </div>
        {lines}
        {banner("article", 2)}
      </div>
    </div>
  );
}
export function remaining(n: number) {
  return (
    "Осталось " + n + " " + (n === 1 ? "пункт" : n < 5 ? "пункта" : "пунктов")
  );
}
export function Readiness({
  data,
  assets,
  href,
  jump,
}: {
  data: CampaignInput;
  assets: Asset[];
  href?: string;
  jump?: (step: string, key: string) => void;
}) {
  const items = requirements(data, assets),
    missing = items.filter((r) => !r.done),
    n = missing.length,
    done = items.length - n;
  return (
    <>
      <div className="row">
        <div
          className={"ring" + (!n ? " done" : "")}
          style={{ "--p": (done / items.length) * 100 } as CSSProperties}
        >
          <span>{n ? done + "/" + items.length : <Check size={18} />}</span>
        </div>
        <div>
          <h3>{n ? remaining(n) : "Готово к публикации"}</h3>
          <span className="meta">
            {n
              ? "Нажмите на пункт, чтобы перейти к нему"
              : "Все обязательные пункты заполнены"}
          </span>
        </div>
      </div>
      <div className="stack tight">
        {missing.map((r) => {
          const banner = banners.find((b) => b.key === r.key);
          const content = (
            <>
              <span className="req-ico">
                {banner ? <ImagePlus size={16} /> : <ArrowRight size={16} />}
              </span>
              <span className="grow">
                <b>{r.label}</b>
                <span className="meta block">
                  {banner
                    ? "Нужно " + dimensions(banner, " / ")
                    : "Нужно заполнить"}
                </span>
              </span>
              <CircleDashed className="req-state" size={18} />
            </>
          );
          return href ? (
            <Link
              className="req"
              key={r.key}
              href={href + "&step=" + r.step + "&field=" + r.key}
            >
              {content}
            </Link>
          ) : (
            <button
              className="req"
              type="button"
              key={r.key}
              onClick={() => jump?.(r.step, r.key)}
            >
              {content}
            </button>
          );
        })}
      </div>
    </>
  );
}
