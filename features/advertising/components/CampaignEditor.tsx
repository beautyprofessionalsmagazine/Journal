"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  Eye,
  File,
  FileText,
  Globe,
  House,
  Images,
  Link2,
  MousePointerClick,
  Pencil,
  Repeat,
  Save,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Tags,
  Type,
  ZapOff,
} from "lucide-react";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  DeviceSwitch,
  FormField,
  Modal,
  Select,
} from "@/shared/components/ui";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { mutateCampaignAction } from "../server/actions";
import {
  banners,
  campaignSchema,
  requirements,
  loopSeconds,
  type Campaign,
  type CampaignInput,
  type Asset,
} from "../lib/model";
import { campaignChanged, editorUrl } from "../lib/dashboard";
import { assetName } from "../lib/asset-name";
import { AssetPicker } from "./AssetPicker";
import {
  Devices,
  Diagram,
  Duration,
  Loop,
  Readiness,
  remaining,
  Segments,
  Status,
} from "./RotationControls";
const steps = [
  [
    "basics",
    "Основное",
    FileText,
    "Кампания показывается во всех доступных местах сайта.",
  ],
  [
    "creative",
    "Баннеры",
    Images,
    "Три горизонтальных файла. JPG, PNG, WebP, AVIF или GIF до 4 МБ каждый.",
  ],
  ["link", "Ссылка", Link2, "Укажите HTTPS-адрес страницы рекламодателя."],
  ["rot", "Ротация", Repeat, "Время показа общее для всех страниц сайта."],
  [
    "review",
    "Проверка",
    CheckCheck,
    "Проверьте права, читаемость и безопасность баннеров.",
  ],
] as const;
const review = [
  [
    ShieldCheck,
    "Права на материалы",
    "У рекламодателя есть права на изображения, шрифты и товарные знаки.",
  ],
  [
    ScanEye,
    "Читается на ПК и телефоне",
    "Текст на всех трёх баннерах читается без увеличения.",
  ],
  [
    ZapOff,
    "Без вспышек",
    "Нет резких мерцаний и вспышек чаще трёх раз в секунду.",
  ],
] as const;
const fields = {
  name: ["Название кампании", Type, "Например, Весенний релиз", 120],
  advertiser: ["Рекламодатель", Building2, "Компания или организатор", 120],
  destination: ["Адрес ссылки", Link2, "https://", 2000],
  cta: ["Подпись ссылки", MousePointerClick, "Узнать больше", 60],
  alt: ["Описание баннера", ScanEye, "Что изображено и написано", 300],
} as const;
const fresh = (initialTime: number): CampaignInput => ({
  name: "",
  advertiser: "",
  format: "section",
  paid: true,
  destination: "",
  alt: "",
  cta: "Подробнее",
  desktopAssetId: null,
  wideAssetId: null,
  rotationSeconds: 25,
  rotationOrder: 0,
  includeInRotation: true,
  mobileAssetId: null,
  posterAssetId: null,
  captionAssetId: null,
  meaningfulAudio: false,
  transcript: "",
  startsAt: new Date(initialTime).toISOString(),
  endsAt: null,
  countdown: false,
  priority: 0,
  pages: ["home", "category", "article"],
  categories: [],
  articleIds: [],
  slots: [],
  creativeReviewed: false,
});
export function CampaignEditor({
  initial,
  initialTime,
  initialAssets,
  initialValues,
  returnTo,
  initialMessage,
  step,
  field,
  loop,
}: {
  initial?: Campaign;
  initialTime: number;
  initialAssets: Asset[];
  initialValues: Partial<CampaignInput>;
  returnTo: string;
  initialMessage: string;
  step?: string;
  field?: string;
  loop: Campaign[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [baseline] = useState(
    () =>
      initial?.draft ??
      initial?.data ?? { ...fresh(initialTime), ...initialValues },
  );
  const [data, setData] = useState(baseline);
  const [checks, setChecks] = useState(() =>
    review.map(() => baseline.creativeReviewed),
  );
  const [assets, setAssets] = useState(initialAssets);
  const [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(false);
  const [leave, setLeave] = useState(""),
    [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState(initialMessage),
    [error, setError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false),
    [savedPreviewPage, setSavedPreviewPage] = useState("home");
  const [width, setWidth] = useState(1440);
  const [index, setIndex] = useState(
    Math.max(
      0,
      steps.findIndex((s) => s[0] === step),
    ),
  );
  const [stage, label, , hint] = steps[index];
  const dirty =
    JSON.stringify(data) !==
    JSON.stringify(saved?.draft ?? saved?.data ?? baseline);
  const active = saved?.state === "active";
  const include =
    data.includeInRotation ?? (active || !saved || saved.state === "draft");
  const items = requirements(data, assets),
    missing = items.filter((i) => !i.done);
  const publishLabel = include
    ? active
      ? "Сохранить в ротации"
      : "Добавить в ротацию"
    : "Сохранить готовой";
  const me: Campaign = {
    id: saved?.id ?? "new",
    version: saved?.version ?? 0,
    state: "active",
    data,
    updatedAt: new Date(initialTime),
  };
  const future = active
    ? loop.map((c) => (c.id === me.id ? me : c))
    : [...loop, me];
  const total = loopSeconds(future);
  useEffect(() => {
    if (!dirty && !uploads) return;
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
      if (
        !a ||
        a.target === "_blank" ||
        e.metaKey ||
        e.ctrlKey ||
        a.origin !== location.origin
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      setLeave(a.href);
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, uploads]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 4000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  useEffect(() => {
    if (
      field &&
      [
        ...Object.keys(fields),
        ...banners.map((b) => b.key),
        "creativeReviewed",
      ].includes(field)
    )
      document.getElementById(field)?.focus();
  }, [field]);
  function jump(next: string, key?: string) {
    setIndex(
      Math.max(
        0,
        steps.findIndex((s) => s[0] === next),
      ),
    );
    requestAnimationFrame(() =>
      document.getElementById(key || "stage-title")?.focus(),
    );
  }
  function patch(change: Partial<CampaignInput>) {
    setData((d) => ({ ...d, ...change }));
    setError("");
  }
  function group(id: string) {
    const group = items.filter((r) => r.step === id),
      left = group.filter((r) => !r.done);
    const invalid = left.some((r) =>
      r.key === "destination"
        ? !!data.destination
        : banners.some((b) => b.key === r.key && !!data[b.key]),
    );
    return {
      ok: group.length > 0 && !left.length,
      invalid,
      progress: group.length
        ? group.length - left.length + "/" + group.length
        : "по желанию",
    };
  }
  const current = group(stage);
  async function mutate(kind: "save" | "publish" | "ready", preview = false) {
    if (busy || uploads) return;
    setError("");
    setNotice("");
    if (kind !== "save" && missing.length) {
      setNotice(remaining(missing.length));
      jump(missing[0].step, missing[0].key);
      return;
    }
    const parsed = campaignSchema.safeParse(data);
    if (!parsed.success) {
      const key = String(parsed.error.issues[0].path[0]);
      setError(
        key === "destination"
          ? "Укажите HTTPS-адрес без логина и пароля."
          : "Укажите название кампании и рекламодателя.",
      );
      jump(items.find((r) => r.key === key)?.step ?? "basics", key);
      return;
    }
    if (kind === "ready" && active && !confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    try {
      const result = await mutateCampaignAction({
        kind,
        id: saved?.id,
        version: saved?.version ?? 0,
        data: { ...parsed.data, includeInRotation: include },
      });
      if (!result.campaign) {
        setError(result.error);
        return;
      }
      const campaign = result.campaign;
      setConfirm(false);
      setSaved(campaign);
      setData(campaign.draft ?? campaign.data);
      if (kind === "save") {
        setNotice("Черновик сохранён. Опубликованная версия не изменилась.");
        if (!saved)
          window.history.replaceState(
            null,
            "",
            editorUrl(campaign.id, returnTo),
          );
        if (preview) setPreviewOpen(true);
      } else {
        const target = new URL(returnTo, location.origin);
        target.searchParams.set("selected", campaign.id);
        if (target.searchParams.get("status") !== campaign.state)
          target.searchParams.delete("status");
        router.push(target.pathname + target.search);
      }
    } catch {
      setError("Не удалось сохранить кампанию. Изменения остались в форме.");
    } finally {
      setBusy(false);
    }
  }
  const actions = (
    <div className="row wrap">
      <Button
        variant="ghost"
        disabled={busy || uploads}
        onClick={() => mutate("save")}
      >
        <Save size={16} />
        Сохранить черновик
      </Button>
      <Button
        disabled={busy || uploads}
        aria-disabled={missing.length > 0}
        onClick={() => mutate(include ? "publish" : "ready")}
      >
        {include ? <Repeat size={16} /> : <BadgeCheck size={16} />}
        {publishLabel}
      </Button>
    </div>
  );
  function input(key: keyof typeof fields) {
    const [title, Icon, ph, max] = fields[key];
    const invalid =
      key === "destination" &&
      data.destination &&
      missing.some((x) => x.key === key);
    return (
      <FormField
        id={key}
        label={title}
        action={
          <span className="counter">
            {data[key].length}/{max}
          </span>
        }
        error={
          invalid
            ? "Укажите корректный HTTPS-адрес без логина и пароля."
            : undefined
        }
      >
        <div className="input-wrap">
          <Icon size={16} />
          <input
            className={
              "input" + (!data[key].trim() ? " is-empty-required" : "")
            }
            id={key}
            type={key === "destination" ? "url" : "text"}
            value={data[key]}
            placeholder={ph}
            maxLength={max}
            onChange={(e) => patch({ [key]: e.target.value })}
            required
          />
          {data[key] && !invalid && (
            <CircleCheck size={16} className="field-ok" />
          )}
        </div>
      </FormField>
    );
  }
  const stages = {
    basics: (
      <div className="stack">
        <div className="grid-2">
          {input("name")}
          {input("advertiser")}
        </div>
        <div className="stack auto-pages">
          <div className="row wrap">
            <span className="sec-ico">
              <Globe size={16} />
            </span>
            <h3>Показ везде, автоматически</h3>
            <HelpPopover title="Размещение">
              Одна кампания занимает все доступные места. На телефоне
              используется мобильный баннер.
            </HelpPopover>
            <span className="tag ok ml-auto">
              <Sparkles size={12} />
              Выбирать не нужно
            </span>
          </div>
          <div className="pages-ill">
            {(
              [
                [House, "Главная", "nwiwi"],
                [FileText, "Статьи", "niiwi"],
                [Tags, "Категории", "niwi"],
                [File, "Другие", "nii"],
              ] as const
            ).map(([Icon, title, pattern]) => (
              <div className="pg" key={title}>
                {[...pattern].map((ch, i) =>
                  ch === "i" ? <i key={i} /> : <b key={i} className={ch} />,
                )}
                <span>
                  <Icon size={13} />
                  {title}
                </span>
              </div>
            ))}
          </div>
        </div>
        <label className="row meta">
          <Checkbox
            checked={data.paid}
            onChange={(e) => patch({ paid: e.target.checked })}
          />
          Платная реклама
        </label>
      </div>
    ),
    creative: (
      <div className="kit">
        {banners.map((banner, i) => (
          <AssetPicker
            key={banner.key}
            index={i}
            banner={banner}
            assets={assets}
            value={data[banner.key]}
            onBusy={setUploads}
            change={(asset) => {
              if (asset && !assets.some((a) => a.id === asset.id))
                setAssets([asset, ...assets]);
              patch({
                [banner.key]: asset?.id ?? null,
                creativeReviewed: false,
              });
              setChecks([false, false, false]);
            }}
          />
        ))}
      </div>
    ),
    link: (
      <div className="stack">
        {input("destination")}
        <div className="grid-2">
          {input("cta")}
          {input("alt")}
        </div>
      </div>
    ),
    rot: (
      <div className="stack">
        <div className="qchoice" role="group" aria-label="Ротация">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              className="qopt"
              aria-pressed={include === v}
              onClick={() => patch({ includeInRotation: v })}
            >
              <span className="sec-ico">
                {v ? <Repeat size={18} /> : <CirclePause size={18} />}
              </span>
              <span className="h3">
                {v
                  ? active
                    ? "Оставить в ротации"
                    : "Добавить в ротацию"
                  : "Пока не показывать"}
              </span>
              <span className="meta">
                {v
                  ? active
                    ? "Остаётся на своём месте в круге"
                    : loop.length
                      ? "Встанет в конец круга и будет сменяться автоматически"
                      : "Сразу займёт все баннеры — круг пока пуст"
                  : "Сохранится готовой, добавить можно позже"}
              </span>
            </button>
          ))}
        </div>
        <Duration
          value={data.rotationSeconds}
          change={(rotationSeconds) => patch({ rotationSeconds })}
        />
        {include && (
          <div className="loop-box">
            <div className="row spread wrap">
              <span className="eyebrow inline-ic">
                <Repeat size={13} />
                Круг после публикации
              </span>
              <span className="meta">
                Круг {total} сек · эта реклама {data.rotationSeconds} сек, ≈{" "}
                {Math.round((data.rotationSeconds / total) * 100)}% времени
              </span>
            </div>
            <Loop loop={future} assets={assets} me={me.id} />
            <Segments loop={future} me={me.id} />
          </div>
        )}
      </div>
    ),
    review: (
      <div className="stack">
        <div className="checks" role="group" aria-label="Проверка баннеров">
          {review.map(([Icon, title, help], i) => (
            <div className="relative" key={title}>
              <button
                className="ccard"
                type="button"
                id={i === 0 ? "creativeReviewed" : undefined}
                aria-pressed={checks[i]}
                onClick={() => {
                  const next = checks.map((v, j) => (i === j ? !v : v));
                  setChecks(next);
                  patch({ creativeReviewed: next.every(Boolean) });
                }}
              >
                <span className="cc-ico">
                  {checks[i] ? <Check size={18} /> : <Icon size={18} />}
                </span>
                {title}
              </button>
              <span className="absolute top-1 right-1">
                <HelpPopover title={title}>{help}</HelpPopover>
              </span>
            </div>
          ))}
        </div>
        <div className="panel panel-pad">
          {[
            ...items.slice(0, -1),
            { key: "rot", step: "rot", label: "Ротация", done: true },
            items.at(-1)!,
          ].map((r) => {
            const asset = assets.find((a) =>
              banners.some((b) => r.key === b.key && data[b.key] === a.id),
            );
            const value = asset
              ? assetName(asset)
              : r.key === "rot"
                ? include
                  ? "В ротации · " + data.rotationSeconds + " сек"
                  : "Пока не показывать"
                : r.key === "creativeReviewed"
                  ? checks.filter(Boolean).length + " из 3"
                  : data[r.key as keyof typeof fields];
            return (
              <div className="summary-line" key={r.key}>
                {r.done ? (
                  <CircleCheck size={17} className="ok" />
                ) : (
                  <CircleDashed size={17} />
                )}
                <span className="meta">{r.label}</span>
                <span className="value ell">{value || "—"}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Изменить: " + r.label}
                  onClick={() =>
                    jump(r.step, r.key === "rot" ? undefined : r.key)
                  }
                >
                  <Pencil size={16} />
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    ),
  };
  return (
    <div className="rotation-ui editor-rotation">
      <div className="page-head">
        <div className="title-row">
          <ButtonLink variant="icon" aria-label="К кампаниям" href={returnTo}>
            <ArrowLeft size={16} />
          </ButtonLink>
          <h1>{saved?.draft?.name || saved?.data.name || "Новая кампания"}</h1>
          <Status state={saved?.state ?? "draft"} />
        </div>
        {actions}
      </div>
      {notice && (
        <div className="toast show" role="status">
          {notice}
        </div>
      )}
      {error && !confirm && (
        <p role="alert" className="editor-alert">
          {error}
        </p>
      )}
      <fieldset disabled={busy} className="min-w-0">
        <nav className="stepper" aria-label="Шаги создания">
          {steps.map(([id, title, Icon], i) => {
            const { ok, invalid, progress } = group(id),
              complete = ok || (id === "rot" && index > i);
            const Mark =
              i === index
                ? Icon
                : invalid
                  ? CircleAlert
                  : complete
                    ? Check
                    : Icon;
            return (
              <button
                className={
                  "step " +
                  (index === i ? "cur" : invalid ? "err" : complete ? "ok" : "")
                }
                key={id}
                aria-current={i === index ? "step" : undefined}
                aria-label={title + " " + progress}
                onClick={() => setIndex(i)}
                type="button"
              >
                <span className="dot">
                  <Mark size={19} />
                </span>
                <span>{title}</span>
                <span className="sub"> {progress}</span>
              </button>
            );
          })}
        </nav>
        <div className="wiz">
          <section className="panel" data-section={stage}>
            <div className="panel-head">
              <div className="sec-head grow">
                <span
                  className={
                    "sec-ico " +
                    (current.ok ? "ok" : current.invalid ? "err" : "")
                  }
                >
                  {current.ok ? (
                    <Check size={18} />
                  ) : current.invalid ? (
                    <CircleAlert size={18} />
                  ) : (
                    index + 1
                  )}
                </span>
                <h2 className="h2" tabIndex={-1} id="stage-title">
                  {label}
                </h2>
                <HelpPopover title={label}>{hint}</HelpPopover>
                <span
                  className={
                    "sec-state tag " +
                    (current.ok ? "ok" : current.invalid ? "err" : "need")
                  }
                >
                  {current.ok
                    ? "Готово"
                    : current.invalid
                      ? "Ошибка"
                      : stage === "rot"
                        ? "Необязательно"
                        : current.progress}
                </span>
              </div>
            </div>
            <div className="panel-pad stage-pad" key={stage}>
              {stages[stage]}
            </div>
            <div className="stage-foot">
              <Button
                variant="ghost"
                disabled={!index || uploads}
                onClick={() => jump(steps[index - 1][0])}
              >
                <ArrowLeft size={16} />
                Назад
              </Button>
              {index < 4 ? (
                <Button
                  variant="secondary"
                  disabled={uploads}
                  onClick={() => jump(steps[index + 1][0])}
                >
                  Далее: {steps[index + 1][1]}
                  <ArrowRight size={16} />
                </Button>
              ) : (
                actions
              )}
            </div>
          </section>
          <aside className="side">
            <div className="panel panel-pad stack">
              <div className="row spread wrap">
                <h3>Везде на сайте</h3>
                <Devices
                  mobile={width === 375}
                  setMobile={(m) => setWidth(m ? 375 : 1440)}
                />
              </div>
              <Diagram data={data} assets={assets} mobile={width === 375} />
              <Button
                variant="lavender"
                size="sm"
                disabled={uploads}
                onClick={() =>
                  dirty || !saved ? mutate("save", true) : setPreviewOpen(true)
                }
              >
                <Eye size={16} />
                На сайте
              </Button>
            </div>
            <div className="panel panel-pad stack">
              <Readiness data={data} assets={assets} jump={jump} />
              {saved && campaignChanged(saved) && (
                <p className="meta">
                  Сохранённые изменения ещё не опубликованы.
                </p>
              )}
            </div>
          </aside>
        </div>
      </fieldset>
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Предпросмотр кампании"
        className="article-preview-modal"
      >
        <div className="preview-toolbar">
          <DeviceSwitch width={width} onChange={setWidth} />
          <Select
            ariaLabel="Страница предпросмотра"
            value={savedPreviewPage}
            onChange={setSavedPreviewPage}
            options={[
              { value: "home", label: "Главная" },
              { value: "category", label: "Категория" },
              { value: "article", label: "Статья" },
            ]}
          />
        </div>
        {saved && (
          <ResponsivePreview width={width}>
            <iframe
              title="Кампания на сайте"
              key={`${saved.version}-${savedPreviewPage}`}
              src={`/admin/advertising/preview?id=${saved.id}&page=${savedPreviewPage}`}
              width={width}
              height={850}
              style={{ maxWidth: "none", border: 0 }}
            />
          </ResponsivePreview>
        )}
      </Modal>
      <ConfirmDialog
        open={confirm}
        title="Убрать из ротации?"
        description="Кампания сохранится готовой, но перестанет показываться."
        confirmLabel="Убрать"
        loadingLabel="Сохранение…"
        isPending={busy}
        error={error}
        onCancel={() => setConfirm(false)}
        onConfirm={() => mutate("ready")}
      />
      <ConfirmDialog
        open={!!leave}
        title="Выйти без сохранения?"
        description="Несохранённые изменения будут потеряны."
        confirmLabel="Выйти"
        onCancel={() => setLeave("")}
        onConfirm={() => {
          setLeave("");
          router.push(leave);
        }}
      />
    </div>
  );
}
