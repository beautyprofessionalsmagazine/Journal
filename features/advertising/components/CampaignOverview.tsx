"use client";
import { useState, useEffect, useRef } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Building2,
  ChartColumn,
  ChartPie,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  Copy,
  ExternalLink,
  Globe,
  Images,
  Link2,
  Monitor,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Repeat,
  ScanEye,
  Search,
  Smartphone,
  Timer,
} from "lucide-react";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  TextLink,
} from "@/shared/components/ui";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import {
  AD_STATUSES,
  advertisingUrl,
  campaignChanged,
  campaignDisplay,
  editorUrl,
  filterCampaigns,
  type AdParams,
} from "../lib/dashboard";
import { statusLabels } from "../lib/labels";
import {
  banners,
  campaignReadiness,
  fits,
  loopSeconds,
  rotation,
  type Campaign,
  type Asset,
} from "../lib/model";
import { mutateCampaignAction } from "../server/actions";
import {
  Diagram,
  Devices,
  Duration,
  Loop,
  Readiness,
  Segments,
  Status,
  Thumb,
} from "./RotationControls";
import { useRotation } from "./useRotation";

type Props = {
  campaigns: Campaign[];
  assets: Asset[];
  params: AdParams;
  serverTime: number;
  totals: { id: string; delivered: number; clicks: number }[] | null;
};
export function CampaignOverview({
  campaigns,
  assets,
  params,
  serverTime,
  totals,
}: Props) {
  const [filters, setFilters] = useState(params);
  const [mobile, setMobile] = useState(false);
  const [site, setSite] = useState(false);
  const [draft, setDraft] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState<"archive" | "pause" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const loop = rotation(campaigns, assets);
  const progress = useRef<HTMLDivElement>(null);
  const clock = useRotation(
    loop.map((c) => c.data.rotationSeconds),
    serverTime,
    progress,
  );
  const list = filterCampaigns(campaigns, filters);
  const selected = list.find((c) => c.id === filters.selected) ?? list[0];
  const total = loopSeconds(loop);
  const pos = loop.findIndex((c) => c.id === selected?.id);
  const active = pos >= 0;
  const data = selected && campaignDisplay(selected);
  const stats = totals?.find((t) => t.id === selected?.id);
  const edit =
    selected &&
    editorUrl(
      selected.id,
      advertisingUrl({ ...filters, selected: selected.id }),
    );
  const preview = site
    ? loop[clock.index]?.data
    : (draft && selected?.draft) || data;
  const missing = data ? campaignReadiness(data, assets).length : 0;
  const length = total + (active ? 0 : (data?.rotationSeconds ?? 0));
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  function filter(change: AdParams) {
    const next = { ...filters, ...change, page: undefined };
    setFilters(next);
    setDraft(false);
    setSite(false);
    setError("");
    window.history.replaceState(null, "", advertisingUrl(next));
  }
  async function mutate(
    kind: "activate" | "move" | "seconds" | "duplicate" | "archive" | "pause",
    seconds?: number,
    delta?: number,
  ) {
    if (pending || !selected) return;
    setPending(true);
    setError("");
    setNotice("");
    const neighbor = delta ? loop[pos + delta] : undefined;
    try {
      const result = await mutateCampaignAction({
        kind,
        id: selected.id,
        version: selected.version,
        ...(seconds ? { seconds } : {}),
        ...(neighbor
          ? {
              direction: delta === 1 ? "later" : "earlier",
              neighbor: { id: neighbor.id, version: neighbor.version },
            }
          : {}),
      });
      if (!result.campaign) {
        setError(result.error);
        return;
      }
      setConfirm(null);
      if (
        kind === "duplicate" ||
        kind === "activate" ||
        kind === "archive" ||
        kind === "pause"
      )
        filter({
          selected: result.campaign.id,
          status: undefined,
          q: undefined,
        });
      setNotice(
        {
          activate: "Кампания добавлена в ротацию",
          pause: "Кампания убрана из ротации",
          move: "Порядок сохранён",
          seconds: "Время показа: " + seconds + " сек",
          archive: "Кампания в архиве",
          duplicate: "Создана копия в черновиках",
        }[kind],
      );
    } catch {
      setError("Не удалось сохранить изменения. Повторите попытку.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div ref={progress}>
      <section className="rotbar" aria-label="Ротация">
        <div className="rot-title">
          <div className="row">
            <span className="sec-ico">
              <Repeat size={16} />
            </span>
            <h2>Ротация</h2>
            <HelpPopover title="Ротация">
              Кампании по очереди занимают все рекламные места сайта. После
              последней круг начинается заново.
            </HelpPopover>
          </div>
          <span className="meta inline-ic">
            <Globe size={15} />
            Все баннеры сайта
          </span>
          <span className="meta inline-ic">
            <Timer size={15} />
            Круг {total} сек · {loop.length}{" "}
            {new Intl.PluralRules("ru").select(loop.length) === "one"
              ? "кампания"
              : new Intl.PluralRules("ru").select(loop.length) === "few"
                ? "кампании"
                : "кампаний"}
          </span>
        </div>
        <Loop
          loop={loop}
          assets={assets}
          clock={clock}
          selected={selected?.id}
          select={(id) =>
            filter({ selected: id, q: undefined, status: undefined })
          }
        />
        <div className="rot-side">
          <Button
            variant="ghost"
            size="sm"
            disabled={!loop.length}
            aria-pressed={clock.paused}
            onClick={clock.toggle}
          >
            {clock.paused ? <Play size={16} /> : <Pause size={16} />}
            {clock.paused ? "Продолжить" : "Пауза"}
          </Button>
          <HelpPopover title="Как работает пауза">
            Останавливает смену только в этом окне.
          </HelpPopover>
        </div>
        <Segments loop={loop} />
      </section>
      {notice && (
        <div className="toast show" role="status">
          {notice}
        </div>
      )}
      <div className="ov">
        <div className="ov-list">
          <label className="search">
            <Search size={16} />
            <input
              type="search"
              className="input"
              maxLength={100}
              aria-label="Кампания или рекламодатель"
              placeholder="Кампания или рекламодатель"
              value={filters.q || ""}
              onChange={(e) =>
                filter({ q: e.target.value, selected: undefined })
              }
            />
          </label>
          <div className="filters" role="group" aria-label="Статус">
            {["", ...AD_STATUSES].map((state) => (
              <Button
                key={state}
                size="sm"
                variant="pill"
                className="chip"
                aria-pressed={(filters.status || "") === state}
                onClick={() => filter({ status: state, selected: undefined })}
              >
                {statusLabels[state] || "Все"}
                <span className="chip-n">
                  {campaigns.filter((c) => !state || c.state === state).length}
                </span>
              </Button>
            ))}
          </div>
          <div className="mlist">
            {list.map((c) => {
              const d = campaignDisplay(c),
                n = campaignReadiness(d, assets).length;
              return (
                <button
                  type="button"
                  key={c.id}
                  className="mcard"
                  aria-current={selected?.id === c.id}
                  onClick={() => filter({ selected: c.id })}
                >
                  <Thumb data={d} assets={assets} />
                  <span className="stack compact">
                    <span className="camp-name ell">{d.name}</span>
                    <span className="camp-adv ell">{d.advertiser}</span>
                    <span className="row wrap compact">
                      <Status state={c.state} />
                      {c.state === "active" && (
                        <span className="tag">
                          <Timer size={11} />
                          {d.rotationSeconds} сек
                        </span>
                      )}
                      {n > 0 && (
                        <span className="tag need">
                          <CircleDashed size={11} />
                          {n}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
            {!list.length && (
              <p className="empty">
                {campaigns.length
                  ? "Ничего не найдено"
                  : "Создайте первую кампанию"}
              </p>
            )}
          </div>
        </div>
        {selected && (
          <>
            <section className="panel ov-prev" aria-label="Предпросмотр">
              <div className="panel-head">
                <div className="seg" role="group" aria-label="Что показать">
                  <Button
                    variant="ghost"
                    aria-pressed={!site}
                    onClick={() => setSite(false)}
                  >
                    <ScanEye size={15} />
                    Эта кампания
                  </Button>
                  <Button
                    variant="ghost"
                    aria-pressed={site}
                    onClick={() => setSite(true)}
                  >
                    <Repeat size={15} />
                    Ротация на сайте
                  </Button>
                </div>
                <HelpPopover title="Предпросмотр">
                  Посмотрите выбранную кампанию или текущую ротацию во всех
                  местах.
                </HelpPopover>
                <Devices mobile={mobile} setMobile={setMobile} />
                {!site &&
                  selected.state !== "draft" &&
                  campaignChanged(selected) && (
                    <div className="seg">
                      <Button
                        variant="ghost"
                        aria-pressed={!draft}
                        onClick={() => setDraft(false)}
                      >
                        На сайте
                      </Button>
                      <Button
                        variant="ghost"
                        aria-pressed={draft}
                        onClick={() => setDraft(true)}
                      >
                        Сохранённая версия
                      </Button>
                    </div>
                  )}
              </div>
              <div className="prev-art">
                {preview ? (
                  <Diagram
                    data={preview}
                    assets={assets}
                    mobile={mobile}
                    big
                    clock={site ? clock : undefined}
                    count={loop.length}
                  />
                ) : (
                  <p className="empty">
                    Ротация пуста — баннеры не показываются
                  </p>
                )}
              </div>
            </section>
            <section className="panel ov-info" aria-label="Сведения и действия">
              <div className="info-sec">
                <div>
                  <Status state={selected.state} />
                </div>
                <h2>{data.name}</h2>
                <span className="meta inline-ic">
                  <Building2 size={15} />
                  {data.advertiser}
                </span>
              </div>
              <div className="info-sec">
                {(active || selected.state === "paused") && (
                  <>
                    <div className="row spread">
                      <span className="eyebrow inline-ic">
                        <Repeat size={13} />
                        Ротация
                      </span>
                      <HelpPopover title="Порядок ротации">
                        Время и порядок меняются на сайте сразу после
                        сохранения.
                      </HelpPopover>
                    </div>
                    {active ? (
                      <div className="pos">
                        <b>{pos + 1}</b>
                        <span className="meta">из {loop.length} в круге</span>
                        <span className="row compact ml-auto">
                          {[-1, 1].map((delta) => {
                            const Icon = delta < 0 ? ArrowLeft : ArrowRight;
                            return (
                              <Button
                                key={delta}
                                variant="icon"
                                aria-label={
                                  delta < 0 ? "Раньше в круге" : "Позже в круге"
                                }
                                disabled={pending || !loop[pos + delta]}
                                onClick={() => mutate("move", undefined, delta)}
                              >
                                <Icon size={16} />
                              </Button>
                            );
                          })}
                        </span>
                      </div>
                    ) : (
                      <span className="meta inline-ic">
                        <CirclePause size={16} />
                        Не показывается на сайте
                      </span>
                    )}
                    <Duration
                      key={selected.id}
                      disabled={pending}
                      value={data.rotationSeconds}
                      change={(n) => mutate("seconds", n)}
                    />
                    <div className="kv">
                      <ChartPie size={16} />
                      <span>Доля показа</span>
                      <b>
                        ≈ {Math.round((data.rotationSeconds / length) * 100)}%
                      </b>
                    </div>
                    <div className="kv">
                      <Repeat size={16} />
                      <span>Повтор каждые</span>
                      <b>{length} сек</b>
                    </div>
                  </>
                )}
                {(selected.state === "draft" || missing > 0) && (
                  <Readiness data={data} assets={assets} href={edit} />
                )}
                {selected.state === "archived" && (
                  <span className="meta">
                    В архиве · обновлено{" "}
                    {new Date(selected.updatedAt).toLocaleDateString("ru-RU", {
                      timeZone: "UTC",
                    })}
                  </span>
                )}
              </div>
              <div className="info-sec">
                <span className="eyebrow inline-ic">
                  <Images size={13} />
                  Баннеры
                </span>
                {banners.map((b) => {
                  const asset = assets.find((a) => a.id === data[b.key]);
                  return (
                    <div className="kv" key={b.key}>
                      {b.key === "mobileAssetId" ? (
                        <Smartphone size={16} />
                      ) : (
                        <Monitor size={16} />
                      )}
                      <span>{b.short}</span>
                      <span className="row meta mono">
                        {asset ? asset.width + "×" + asset.height : "нет файла"}
                        {fits(asset, b) ? (
                          <CircleCheck
                            className="ok"
                            size={16}
                            aria-label="Подходит"
                          />
                        ) : (
                          <CircleAlert
                            className="bad"
                            size={16}
                            aria-label="Нужна замена"
                          />
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="info-sec">
                <span className="eyebrow inline-ic">
                  <Link2 size={13} />
                  Ссылка
                </span>
                {data.destination ? (
                  <TextLink
                    className="ell"
                    href={data.destination}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {data.destination.slice(8)}
                    <ExternalLink size={13} />
                  </TextLink>
                ) : (
                  "Не указана"
                )}
                {data.cta && (
                  <span className="meta inline-ic">
                    <MousePointerClick size={15} />
                    {data.cta}
                  </span>
                )}
              </div>
              <div className="info-sec">
                <span className="eyebrow inline-ic">
                  <ChartColumn size={13} />
                  За 30 дней
                </span>
                {totals ? (
                  <div className="mini-stats">
                    {[
                      [stats?.delivered ?? 0, "доставки"],
                      [stats?.clicks ?? 0, "клики"],
                      [
                        stats?.delivered
                          ? ((stats.clicks * 100) / stats.delivered)
                              .toFixed(1)
                              .replace(".", ",") + "%"
                          : "—",
                        "CTR",
                      ],
                    ].map(([v, l]) => (
                      <div key={l}>
                        <span className="num">{v}</span>
                        <span className="meta">{l}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  "Статистика недоступна"
                )}
              </div>
              <div className="info-sec info-actions">
                {error && !confirm && <p role="alert">{error}</p>}
                {selected.state === "paused" && (
                  <Button
                    variant="secondary"
                    disabled={pending || !!missing}
                    onClick={() => mutate("activate")}
                  >
                    <Repeat size={16} />
                    Добавить в ротацию
                  </Button>
                )}
                <ButtonLink variant="secondary" href={edit}>
                  <Pencil size={16} />
                  {selected.state === "draft"
                    ? "Продолжить заполнение"
                    : "Редактировать"}
                </ButtonLink>
                <div className="row wrap justify-center">
                  {active && (
                    <Button
                      variant="ghost"
                      disabled={pending}
                      onClick={() => setConfirm("pause")}
                    >
                      <CirclePause size={16} />
                      Убрать из ротации
                    </Button>
                  )}
                  <Button
                    variant="icon"
                    aria-label="Копия"
                    disabled={pending}
                    onClick={() => mutate("duplicate")}
                  >
                    <Copy size={16} />
                  </Button>
                  {!active && selected.state !== "archived" && (
                    <Button
                      variant="icon"
                      aria-label="В архив"
                      disabled={pending}
                      onClick={() => setConfirm("archive")}
                    >
                      <Archive size={16} />
                    </Button>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
      <ConfirmDialog
        open={!!confirm}
        title={
          confirm === "archive" ? "Отправить в архив?" : "Убрать из ротации?"
        }
        description={
          (data?.name || "") +
          " останется в списке кампаний. Файлы и статистика сохранятся."
        }
        confirmLabel={confirm === "archive" ? "В архив" : "Убрать"}
        isPending={pending}
        loadingLabel="Сохранение…"
        error={error}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && mutate(confirm)}
      />
    </div>
  );
}
