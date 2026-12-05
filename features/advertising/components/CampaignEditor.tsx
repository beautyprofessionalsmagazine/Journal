"use client";

import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import {
  CalendarDays,
  CheckCheck,
  FileText,
  Images,
  Link2,
  PanelsTopLeft,
  Eye,
  Save,
  Send,
  Pause,
  Copy,
  Archive,
  Pencil,
  Home,
  Tags,
  Globe,
  PanelTop,
  RectangleHorizontal,
  RectangleEllipsis,
  Video,
  CircleAlert,
  CircleCheck,
  ExternalLink,
} from "lucide-react";
import { EditorSectionNav } from "@/features/admin/components/EditorSectionNav";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  FormField,
  Select,
  ConfirmDialog,
  TextLink,
  Modal,
  DeviceSwitch,
} from "@/shared/components/ui";
import { mutateCampaignAction } from "../server/actions";
import { AdUnit } from "./AdUnit";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import {
  campaignChanged,
  FORMAT_LABELS,
  utcLabel,
  type AdSlot,
} from "../lib/dashboard";
import { adMessage } from "../lib/labels";
import { AssetPicker } from "./AssetPicker";
import {
  campaignReadiness,
  campaignSchema,
  type Campaign,
  type CampaignInput,
  type Asset,
} from "../lib/model";
const fresh = (initialTime: number): CampaignInput => ({
  name: "",
  advertiser: "",
  format: "section",
  paid: true,
  destination: "",
  alt: "",
  cta: "Подробнее",
  desktopAssetId: null,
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
  initialMessage = "",
  categories,
  articles,
  initialValues = {},
  slots,
  returnTo = "/admin/advertising",
}: {
  initial?: Campaign;
  initialTime: number;
  initialAssets: Asset[];
  initialMessage?: string;
  slots: AdSlot[];
  initialValues?: Partial<CampaignInput>;
  returnTo?: string;
  categories: string[];
  articles: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [baseline] = useState<CampaignInput>(() => ({
    ...(initial?.draft ||
      initial?.data || { ...fresh(initialTime), ...initialValues }),
  }));
  const [data, setData] = useState<CampaignInput>(baseline);
  const [assets, setAssets] = useState(initialAssets);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [operation,setOperation]=useState<string|null>(null);
  const [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(0),
    [message, setMessage] = useState(initialMessage),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"publish" | "archive" | null>(null),
    [leave, setLeave] = useState("");
  const [width, setWidth] = useState(1024);
  const [reviewTime] = useState(initialTime);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [savedPreviewPage, setSavedPreviewPage] = useState("home");
  const [activeSection, setActiveSection] = useState("identity");
  const sections = [
    { id: "identity", label: "Основное", icon: FileText },
    { id: "assets", label: "Материалы", icon: Images },
    { id: "destination", label: "Ссылка", icon: Link2 },
    { id: "placement", label: "Размещение", icon: PanelsTopLeft },
    { id: "schedule", label: "Расписание", icon: CalendarDays },
    { id: "review", label: "Проверка", icon: CheckCheck },
  ];
  function goSection(id: string) {
    setActiveSection(id);
    const section = document.getElementById(`campaign-section-${id}`);
    section?.scrollIntoView({ block: "start" });
    section?.focus({ preventScroll: true });
  }
  const readiness = [
    ...(!data.name.trim() || !data.advertiser.trim()
      ? ["Add campaign name and advertiser."]
      : []),
    ...campaignReadiness(data, assets),
    ...(!campaignSchema.safeParse(data).success
      ? ["Check the campaign fields, HTTPS destination and UTC schedule."]
      : []),
    ...(data.endsAt && Date.parse(data.endsAt) <= reviewTime
      ? ["Choose a future end time."]
      : []),
  ];
  const dirty =
    JSON.stringify(
      campaignSchema.safeParse(data).success
        ? campaignSchema.parse(data)
        : data,
    ) !==
    JSON.stringify(
      saved
        ? campaignSchema.parse(saved.draft || saved.data)
        : baseline,
    );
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
  const patch = <K extends keyof CampaignInput>(
    key: K,
    value: CampaignInput[K],
  ) => {
    setData((d) => {
      const next = { ...d, [key]: value };
      return next;
    });
    setError("");
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };
  async function mutate(
    kind: "save" | "publish" | "pause" | "duplicate" | "archive",
  ) {
    if (busy || uploads) return;
    setOperation(kind);
    setMessage("");
    if (kind === "save") {
      const parsed = campaignSchema.safeParse(data);
      if (!parsed.success) {
        const errors: Record<string, string> = {};
        const labels: Record<string, string> = {
          name: "Укажите название (до 120 символов).",
          advertiser: "Укажите рекламодателя (до 120 символов).",
          destination: "Укажите корректный HTTPS-адрес без логина и пароля.",
          startsAt: "Укажите дату и время UTC.",
          endsAt: "Окончание должно быть позже начала.",
          priority: "Укажите целое число от 0 до 100.",
        };
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0]);
          errors[key] = labels[key] || "Проверьте значение и допустимую длину.";
        }
        setFieldErrors(errors);
        setError("Проверьте отмеченные поля. Изменения остались в форме.");
        const first = Object.keys(errors)[0];
        const ids: Record<string, string> = {
          startsAt: "start",
          endsAt: "end",
        };
        document.getElementById(`campaign-${ids[first] || first}`)?.focus();
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      const result = await mutateCampaignAction({
        kind,
        id: saved?.id,
        version: saved?.version || 0,
        ...(kind === "save" ? { data } : {}),
      });
      if (result.error) setError(adMessage(result.error));
      else if (result.campaign) {
        setSaved(result.campaign);
        if (kind !== "pause" && kind !== "archive")
          setData(result.campaign.draft || result.campaign.data);
        setMessage(adMessage(result.message || "Сохранено."));
        setConfirm(null);
        if (!saved || kind === "duplicate")
          router.replace(
            `/admin/advertising/${result.campaign.id}?saved=${kind === "duplicate" ? "copy" : "draft"}${returnTo !== "/admin/advertising" ? `&returnTo=${encodeURIComponent(returnTo)}` : ""}`,
          );
        router.refresh();
        return true;
      }
    } catch {
      setError(
        "Соединение прервано. Изменения сохранены в форме. Если сохранение могло завершиться, обновите страницу перед повторной попыткой.",
      );
    } finally {
      setBusy(false);
    }
  }
  const desktop = assets.find((a) => a.id === data.desktopAssetId);
  const selected = {
    campaign: {
      id: saved?.id || "preview",
      state: "draft" as const,
      version: saved?.version || 0,
      data,
      updatedAt: new Date(),
    },
    slot: data.slots[0] || "preview",
    desktop: desktop!,
    mobile: assets.find((a) => a.id === data.mobileAssetId) || null,
    poster: assets.find((a) => a.id === data.posterAssetId) || null,
    captions: assets.find((a) => a.id === data.captionAssetId) || null,
  };
  const field = (
    key: "name" | "advertiser" | "destination" | "alt" | "cta",
    label: string,
  ) => (
    <FormField
      key={key}
      id={`campaign-${key}`}
      label={label}
      error={fieldErrors[key]}
    >
      <input
        className="input-control"
        id={`campaign-${key}`}
        value={data[key]}
        aria-invalid={!!fieldErrors[key]}
        aria-describedby={
          fieldErrors[key] ? `campaign-${key}-error` : undefined
        }
        onChange={(e) => patch(key, e.target.value)}
      />
    </FormField>
  );
  return (
    <div className="campaign-editor">
      <div className="campaign-actions">
        <span>
          <strong className="block">{data.name || "Без названия"}</strong>
          {dirty
            ? "Есть несохранённые изменения"
            : saved
              ? "Черновик сохранён"
              : "Новая кампания"}
          {saved ? ` · Версия ${saved.version}` : ""}
        </span>
        <Button
          onClick={() => void mutate("save")}
          isLoading={busy && operation === "save"}
          feedback={operation === "save" ? error ? "error" : message && !dirty ? "success" : "idle" : "idle"}
          feedbackLabel={error || message}
          loadingLabel="Сохранение…"
          variant="secondary"
          disabled={!!uploads}
        >
          <Save size={16} aria-hidden="true" /> Сохранить черновик
        </Button>
        <Button
          disabled={!saved || dirty || busy || !!uploads || !!readiness.length}
          feedback={operation === "publish" ? error ? "error" : message ? "success" : "idle" : "idle"}
          feedbackLabel={error || message}
          isLoading={busy && operation === "publish"}
          loadingLabel="Публикация"
          onClick={() => setConfirm("publish")}
        >
          <Send size={16} aria-hidden="true" /> Опубликовать / запланировать
        </Button>
        {saved?.state === "active" && (
          <Button
            variant="secondary"
            disabled={busy}
            isLoading={busy && operation === "pause"}
            loadingLabel="Сохранение"
            feedback={operation === "pause" ? error ? "error" : message ? "success" : "idle" : "idle"}
            feedbackLabel={error || message}
            onClick={() => void mutate("pause")}
          >
            <Pause size={16} aria-hidden="true" /> Приостановить
          </Button>
        )}
        {saved && (
          <>
            <Button
              variant="text"
              disabled={dirty || busy}
              isLoading={busy && operation === "duplicate"}
            loadingLabel="Сохранение"
            feedback={operation === "duplicate" ? error ? "error" : message ? "success" : "idle" : "idle"}
            feedbackLabel={error || message}
            onClick={() => void mutate("duplicate")}
            >
              <Copy size={16} aria-hidden="true" /> Дублировать
            </Button>
            <Button
              variant="text"
              disabled={busy || !!uploads || saved.state === "archived"}
              onClick={() => setConfirm("archive")}
            >
              <Archive size={16} aria-hidden="true" /> Архивировать
            </Button>
          </>
        )}
      </div>
      <div className="min-h-10 py-3" aria-live="polite">
        {message && <p role="status">{message}</p>}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
      </div>
      <div className="campaign-editor-grid">
        <EditorSectionNav
          className="campaign-section-nav"
          label="Разделы редактора кампании"
          sections={sections}
          activeId={activeSection}
          onNavigate={goSection}
        />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void mutate("save");
          }}
          className="campaign-form"
        >
          <fieldset
            disabled={busy}
            id="campaign-section-identity"
            tabIndex={-1}
          >
            <legend>
              <h2>
                <FileText size={18} aria-hidden="true" />
                Основное
              </h2>
            </legend>
            <div className="campaign-fields">
              {field("name", "Название кампании")}
              {field("advertiser", "Рекламодатель / организатор")}
              <Select
                label="Формат"
                hint={data.format === "top" ? "ПК: 728×90 или 970×90; телефон: 320×50 или 320×100." : data.format === "section" ? "ПК: 970×250; телефон: 300×250." : data.format === "inline" ? "Прямоугольник 300×250 на всех экранах." : "Видео MP4 H.264, 16:9, до 30 секунд и 4 МБ. Требуется статичный постер."}
                value={data.format}
                onChange={(v) => {
                  patch("format", v as CampaignInput["format"]);
                  if (v !== "top") patch("countdown", false);
                }}
                options={[
                  {
                    value: "top",
                    label: "Над шапкой",
                    icon: <PanelTop size={17} aria-hidden="true" />,
                  },
                  {
                    value: "section",
                    label: "Между разделами",
                    icon: <RectangleHorizontal size={17} aria-hidden="true" />,
                  },
                  {
                    value: "inline",
                    label: "Внутри статьи",
                    icon: <RectangleEllipsis size={17} aria-hidden="true" />,
                  },
                  {
                    value: "video",
                    label: "Видео",
                    icon: <Video size={17} aria-hidden="true" />,
                  },
                ]}
              />
              <label className="flex items-center gap-3">
                <Checkbox
                  checked={data.paid}
                  onChange={(e) => patch("paid", e.target.checked)}
                />
                Платное размещение (метка «Реклама»)
              </label>
            </div>
          </fieldset>
          <fieldset disabled={busy} id="campaign-section-assets" tabIndex={-1}>
            <legend>
              <h2>
                <Images size={18} aria-hidden="true" />
                Материалы <HelpPopover title="Подготовка материалов">JPG, PNG, WebP, AVIF, GIF или MP4 H.264. До 4 МБ и 30 секунд. Оригиналы сохраняются; для GIF создаётся статичная версия. Перед публикацией проверьте права, читаемость и отсутствие вспышек.</HelpPopover>
              </h2>
            </legend>
            <div className="campaign-fields">
              {(
                [
                  "desktopAssetId",
                  "mobileAssetId",
                  "posterAssetId",
                  "captionAssetId",
                ] as const
              )
                .filter(
                  (key) => data.format === "video" ? key !== "mobileAssetId" : key === "desktopAssetId" || key === "mobileAssetId",
                )
                .map((key) => (
                  <AssetPicker
                    key={key}
                    role={key}
                    label={
                      {
                        desktopAssetId: "Основной материал",
                        mobileAssetId: "Мобильная версия",
                        posterAssetId: "Постер видео",
                        captionAssetId: "Субтитры · WebVTT",
                      }[key]
                    }
                    value={data[key]}
                    assets={assets}
                    onChange={(id) => patch(key, id)}
                    onAsset={(asset) => {
                      setAssets((a) => [asset, ...a]);
                      patch(key, asset.id);
                    }}
                    onBusy={(value) =>
                      setUploads((n) => Math.max(0, n + (value ? 1 : -1)))
                    }
                  />
                ))}
              {field("alt", "Альтернативный текст")}
              {data.format === "video" && (
                <>
                  <label className="flex gap-3 items-center">
                    <Checkbox
                      checked={data.meaningfulAudio}
                      onChange={(e) =>
                        patch("meaningfulAudio", e.target.checked)
                      }
                    />
                    Видео содержит значимую речь или звук
                  </label>
                  <FormField id="campaign-transcript" label="Расшифровка видео">
                    <textarea
                      className="input-control min-h-32 resize-none"
                      id="campaign-transcript"
                      value={data.transcript}
                      onChange={(e) => patch("transcript", e.target.value)}
                    />
                  </FormField>
                </>
              )}
            </div>
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-destination"
            tabIndex={-1}
          >
            <legend>
              <h2>
                <Link2 size={18} aria-hidden="true" />
                Ссылка
              </h2>
            </legend>
            <div className="campaign-fields">
              {field("destination", "Адрес назначения (HTTPS)")}
              {field("cta", "Подпись ссылки")}
            </div>
            {data.destination.startsWith("https://") && (
              <TextLink
                className="inline-block py-3 break-all"
                href={data.destination}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={16} aria-hidden="true" /> Проверить ссылку
              </TextLink>
            )}
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-placement"
            tabIndex={-1}
          >
            <legend>
              <h2>
                <PanelsTopLeft size={18} aria-hidden="true" />
                Размещение и аудитория
              </h2>
            </legend>
            <div
              className="campaign-page-targets"
              role="group"
              aria-label="Страницы показа"
            >
              <Button
                variant="pill"
                aria-pressed={["home", "category", "article"].every((page) =>
                  data.pages.includes(page as CampaignInput["pages"][number]),
                )}
                onClick={() =>
                  setData((d) => ({
                    ...d,
                    pages: ["home", "category", "article"],
                    categories: [],
                    articleIds: [],
                    slots: [],
                  }))
                }
              >
                <Globe size={17} aria-hidden="true" />
                Все страницы
              </Button>
              {(
                [
                  ["home", "Главная", Home],
                  ["category", "Категории", Tags],
                  ["article", "Статьи", FileText],
                ] as const
              ).map(([page, label, Icon]) => (
                <Button
                  key={page}
                  variant="pill"
                  aria-pressed={data.pages.includes(page)}
                  onClick={() => {
                    patch(
                      "pages",
                      data.pages.includes(page)
                        ? data.pages.filter((value) => value !== page)
                        : [...data.pages, page],
                    );
                    setSavedPreviewPage(page);
                  }}
                >
                  <Icon size={17} aria-hidden="true" />
                  {label}
                </Button>
              ))}
            </div>

            <details className="py-4">
              <summary>Ограничить категориями или статьями <HelpPopover title="Условия показа">Пустые списки означают все материалы. Если заполнены оба списка, должны совпасть оба условия.</HelpPopover></summary>
              <div className="campaign-checks">
                {categories.map((category) => (
                  <label key={category}>
                    <Checkbox
                      checked={data.categories.includes(category)}
                      onChange={(e) =>
                        patch(
                          "categories",
                          e.target.checked
                            ? [...data.categories, category]
                            : data.categories.filter((v) => v !== category),
                        )
                      }
                    />
                    {category}
                  </label>
                ))}
              </div>
              <div className="campaign-targets">
                {articles.map((article) => (
                  <label className="flex gap-3 py-2" key={article.id}>
                    <Checkbox
                      checked={data.articleIds.includes(article.id)}
                      onChange={(e) =>
                        patch(
                          "articleIds",
                          e.target.checked
                            ? [...data.articleIds, article.id]
                            : data.articleIds.filter((v) => v !== article.id),
                        )
                      }
                    />
                    {article.title}
                  </label>
                ))}
              </div>
            </details>
            <details><summary>Позиции на странице <HelpPopover title="Позиции рекламы">Без ограничений система выбирает подходящие позиции на выбранных страницах, максимум два объявления. Существующие выбранные позиции сохраняются.</HelpPopover></summary>
              <Button variant="text" aria-pressed={!data.slots.length} onClick={()=>patch("slots",[])}>Автоматически</Button>
              <div className="campaign-checks">{slots.filter(slot=>data.format==="top" ? slot.value==="top" : slot.value!=="top").map(slot=><label key={slot.value}><Checkbox checked={data.slots.includes(slot.value)} disabled={!slot.available && !data.slots.includes(slot.value)} onChange={event=>patch("slots",event.target.checked ? [...data.slots,slot.value] : data.slots.filter(value=>value!==slot.value))}/>{slot.label}</label>)}</div>
            </details>
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-schedule"
            tabIndex={-1}
          >
            <legend>
              <h2>
                <CalendarDays size={18} aria-hidden="true" />
                Расписание · UTC <HelpPopover title="Как работает расписание">Начало включительно, окончание исключительно. После окончания новые показы прекращаются; открытый блок сохраняет своё место.</HelpPopover>
              </h2>
            </legend>
            <div className="campaign-fields">
              <FormField
                id="campaign-start"
                label="Начало · UTC"
                error={fieldErrors.startsAt}
              >
                <input
                  className="input-control"
                  id="campaign-start"
                  aria-invalid={!!fieldErrors.startsAt}
                  aria-describedby={
                    fieldErrors.startsAt ? "campaign-start-error" : undefined
                  }
                  type="datetime-local"
                  value={data.startsAt.slice(0, 16)}
                  onChange={(e) => {
                    if (e.target.value)
                      patch("startsAt", `${e.target.value}:00.000Z`);
                  }}
                />
              </FormField>
              <FormField
                id="campaign-end"
                label="Окончание · UTC (необязательно)"
                error={fieldErrors.endsAt}
              >
                <input
                  className="input-control"
                  id="campaign-end"
                  aria-invalid={!!fieldErrors.endsAt}
                  aria-describedby={
                    fieldErrors.endsAt ? "campaign-end-error" : undefined
                  }
                  type="datetime-local"
                  value={data.endsAt?.slice(0, 16) || ""}
                  onChange={(e) =>
                    patch(
                      "endsAt",
                      e.target.value ? `${e.target.value}:00.000Z` : null,
                    )
                  }
                />
              </FormField>
              <FormField
                id="campaign-priority"
                label="Приоритет (0–100)"
                error={fieldErrors.priority}
              >
                <input
                  className="input-control"
                  id="campaign-priority"
                  aria-invalid={!!fieldErrors.priority}
                  aria-describedby={
                    fieldErrors.priority ? "campaign-priority-error" : undefined
                  }
                  type="number"
                  min={0}
                  max={100}
                  value={data.priority}
                  onChange={(e) => patch("priority", Number(e.target.value))}
                />
              </FormField>
              <FormField
                id="campaign-priority-range"
                label={`Быстрая настройка приоритета: ${data.priority}`}
              >
                <input
                  id="campaign-priority-range"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={data.priority}
                  onChange={(e) => patch("priority", Number(e.target.value))}
                  className="w-full min-h-11 accent-[var(--color-plum)]"
                />
              </FormField>
              {data.format === "top" && (
                <label className="flex items-center gap-3">
                  <Checkbox
                    checked={data.countdown}
                    onChange={(e) => patch("countdown", e.target.checked)}
                  />
                  Показывать отсчёт до фактического окончания
                </label>
              )}
            </div>

          </fieldset>
          <fieldset disabled={busy} id="campaign-section-review" tabIndex={-1}>
            <legend>
              <h2>
                <CheckCheck size={18} aria-hidden="true" />
                Проверка
              </h2>
            </legend>
            <dl className="ad-details campaign-review-summary">
              {[
                ["Кампания", data.name || "Не указано", "identity"],
                ["Рекламодатель", data.advertiser || "Не указано", "identity"],
                ["Формат", FORMAT_LABELS[data.format], "identity"],
                ["Ссылка", data.destination || "Не указано", "destination"],
                [
                  "Размещения",
                  data.pages
                    .map(
                      (p) =>
                        ({
                          home: "Главная",
                          category: "Категории",
                          article: "Статьи",
                          other: "Другие страницы",
                        })[p],
                    )
                    .join(" · ") || "Не выбрано",
                  "placement",
                ],
                ["Начало · UTC", utcLabel(data.startsAt), "schedule"],
                [
                  "Окончание · UTC",
                  data.endsAt ? utcLabel(data.endsAt) : "Без окончания",
                  "schedule",
                ],
              ].map(([label, value, section]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  <dd className="campaign-review-action">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Изменить: ${label.toLowerCase()}`}
                      title={`Изменить: ${label.toLowerCase()}`}
                      onClick={() => goSection(section)}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </Button>
                  </dd>
                </div>
              ))}
            </dl>
            <label className="flex gap-3">
              <Checkbox
                checked={data.creativeReviewed}
                onChange={(e) => patch("creativeReviewed", e.target.checked)}
              />
              Проверены права, читаемость на ПК и телефоне, отсутствие вспышек и
              синхронные субтитры для значимого звука.
            </label>
            <p className="campaign-review-state">
              {readiness.length ? (
                <CircleAlert size={17} aria-hidden="true" />
              ) : (
                <CircleCheck size={17} aria-hidden="true" />
              )}
              {readiness.length
                ? `Осталось проверить: ${readiness.length}. Причины — в блоке готовности.`
                : "Все обязательные пункты заполнены."}
            </p>
          </fieldset>
        </form>
        <aside
          className="campaign-preview-column"
          aria-label="Предпросмотр и готовность кампании"
        >
          <section className="ad-panel">
            <header className="ad-section-heading">
              <h2>Материал</h2>
              <DeviceSwitch width={width} onChange={setWidth} />
            </header>
            {desktop ? (
              <AdUnit
                key={`${data.desktopAssetId}-${data.mobileAssetId}-${width}`}
                ad={{
                  ...selected,
                  desktop:
                    width === 375 && selected.mobile
                      ? selected.mobile
                      : selected.desktop,
                  mobile: null,
                }}
                preview
                locale="ru"
              />
            ) : (
              <div className="ad-empty">
                <Images />
                <p>Выберите рекламный материал</p>
              </div>
            )}
            <Button
              variant="lavender"
              disabled={busy || !!uploads}
              onClick={async () => {
                if (dirty || !saved) {
                  const ok = await mutate("save");
                  if (!ok) return;
                }
                setPreviewOpen(true);
              }}
            >
              <Eye size={16} />
              На сайте
            </Button>
          </section>
          <section className="ad-panel campaign-readiness">
            <h3>
              {readiness.length ? (
                <CircleAlert size={18} aria-hidden="true" />
              ) : (
                <CircleCheck size={18} aria-hidden="true" />
              )}
              Готовность к публикации
            </h3>
            <p>
              {readiness.length
                ? `Пунктов для проверки: ${readiness.length}`
                : "Готово к проверке и публикации"}
            </p>
            <div className="campaign-readiness-groups">
              {sections.map(({ id, label, icon: Icon }) => {
                const reasons = readiness.filter(
                  (reason) => readinessSection(reason) === id,
                );
                if (!reasons.length) return null;
                return (
                  <details key={id}>
                    <summary>
                      <Icon size={16} aria-hidden="true" />
                      <span>{label}</span>
                      <span>{reasons.length}</span>
                    </summary>
                    <ul>
                      {reasons.map((reason) => (
                        <li key={reason}>{adMessage(reason)}</li>
                      ))}
                    </ul>
                    <Button
                      variant="text"
                      size="sm"
                      onClick={() => goSection(id)}
                    >
                      <Pencil size={14} aria-hidden="true" /> Исправить
                    </Button>
                  </details>
                );
              })}
            </div>
            {saved && campaignChanged(saved) && (
              <p className="ad-note">
                Сохранённые изменения ещё не опубликованы.
              </p>
            )}
            <Button
              size="sm"
              variant="text"
              onClick={() => goSection("review")}
            >
              Перейти к проверке
            </Button>
          </section>
        </aside>
      </div>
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
        locale="ru"
        loadingLabel="Сохранение…"
        open={!!confirm}
        title={
          confirm === "publish"
            ? "Опубликовать кампанию?"
            : "Архивировать кампанию?"
        }
        description={
          confirm === "publish"
            ? "Сохранённый черновик начнёт показываться по расписанию UTC с учётом аудитории и ограничения в два блока на страницу."
            : "Новые показы прекратятся. Материалы и история кампании сохранятся."
        }
        confirmLabel={
          confirm === "publish"
            ? "Опубликовать / запланировать"
            : "Архивировать кампанию"
        }
        cancelLabel="Продолжить редактирование"
        intent={confirm === "publish" ? "primary" : "destructive"}
        isPending={busy}
        error={error}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void mutate(confirm!)}
      />
      <ConfirmDialog
        locale="ru"
        loadingLabel="Сохранение…"
        open={!!leave}
        title="Выйти без сохранения?"
        description="Несохранённые изменения будут потеряны."
        confirmLabel="Выйти"
        cancelLabel="Продолжить редактирование"
        onCancel={() => setLeave("")}
        onConfirm={() => {
          const destination = leave;
          setData(saved?.draft || saved?.data || data);
          setLeave("");
          router.push(destination);
        }}
      />
    </div>
  );
}

function readinessSection(reason: string) {
  if (/name and advertiser/.test(reason)) return "identity";
  if (/page type|placement/.test(reason)) return "placement";
  if (/end time|schedule|campaign fields/.test(reason)) return "schedule";
  if (/destination/.test(reason)) return "destination";
  if (/Review lettering/.test(reason)) return "review";
  return "assets";
}
