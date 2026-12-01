"use client";
import {
  CalendarDays,
  CheckCheck,
  FileText,
  Images,
  Link2,
  PanelsTopLeft,
} from "lucide-react";
import { EditorSectionNav } from "@/features/admin/components/EditorSectionNav";
import { SlotThumbnail } from "./SlotThumbnail";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ButtonLink,
  FormField,
  Select,
  ConfirmDialog,
  TextLink,
} from "@/shared/components/ui";
import { mutateCampaignAction } from "../server/actions";
import { AdUnit } from "./AdUnit";
import { PlacementPreview } from "./PlacementPreview";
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
  compatible,
  type Campaign,
  type CampaignInput,
  type Asset,
} from "../lib/model";
const fresh = (): CampaignInput => ({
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
  startsAt: new Date().toISOString(),
  endsAt: null,
  countdown: false,
  priority: 0,
  pages: ["home"],
  categories: [],
  articleIds: [],
  slots: [],
  creativeReviewed: false,
});
export function CampaignEditor({
  initial,
  initialAssets,
  initialMessage = "",
  slots,
  categories,
  articles,
  initialValues = {},
  returnTo = "/admin/advertising",
}: {
  initial?: Campaign;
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
  const [baseline] = useState<CampaignInput>(
    () => initial?.draft || initial?.data || { ...fresh(), ...initialValues },
  );
  const [data, setData] = useState<CampaignInput>(baseline);
  const [assets, setAssets] = useState(initialAssets);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(0),
    [message, setMessage] = useState(initialMessage),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"publish" | "archive" | null>(null),
    [leave, setLeave] = useState("");
  const [width, setWidth] = useState(1024);
  const [reviewTime] = useState(() => Date.now());
  const [previewPage, setPreviewPage] = useState<string>(
    baseline.pages[0] || "home",
  );
  const [savedPreviewPage, setSavedPreviewPage] = useState("home");
  const [automatic, setAutomatic] = useState(false);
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
    ...(data.slots.some(
      (value) => !slots.some((s) => s.value === value && s.available),
    )
      ? ["Choose available placements in the published layout."]
      : []),
  ];
  const dirty =
    JSON.stringify(
      campaignSchema.safeParse(data).success
        ? campaignSchema.parse(data)
        : data,
    ) !==
    JSON.stringify(
      saved ? campaignSchema.parse(saved.draft || saved.data) : baseline,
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
  function recommend(next: CampaignInput) {
    const eligible = slots.filter(
      (s) => s.available && compatible(next.format, s.value),
    );
    if (next.format === "top") return next.pages.length ? ["top"] : [];
    return ["home", "article"].flatMap((page) =>
      next.pages.includes(page as "home" | "article")
        ? eligible
            .filter((s) => s.value.startsWith(page + ":"))
            .sort((a, b) => a.count - b.count)
            .slice(0, 1)
            .map((s) => s.value)
        : [],
    );
  }
  const patch = <K extends keyof CampaignInput>(
    key: K,
    value: CampaignInput[K],
  ) => {
    setData((d) => {
      const next = { ...d, [key]: value };
      return automatic && (key === "format" || key === "pages")
        ? { ...next, slots: recommend(next) }
        : next;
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
          isLoading={busy}
          loadingLabel="Сохранение…"
          variant="secondary"
          disabled={!!uploads}
        >
          Сохранить черновик
        </Button>
        <Button
          disabled={!saved || dirty || busy || !!uploads || !!readiness.length}
          onClick={() => setConfirm("publish")}
        >
          Опубликовать / запланировать
        </Button>
        {saved?.state === "active" && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void mutate("pause")}
          >
            Приостановить
          </Button>
        )}
        {saved && (
          <>
            <Button
              variant="text"
              disabled={dirty || busy}
              onClick={() => void mutate("duplicate")}
            >
              Дублировать
            </Button>
            <Button
              variant="text"
              disabled={busy || !!uploads || saved.state === "archived"}
              onClick={() => setConfirm("archive")}
            >
              Архивировать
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
              <h2>Основное</h2>
            </legend>
            <div className="campaign-fields">
              {field("name", "Название кампании")}
              {field("advertiser", "Рекламодатель / организатор")}
              <Select
                label="Формат"
                value={data.format}
                onChange={(v) => {
                  patch("format", v as CampaignInput["format"]);
                  if (v !== "top") patch("countdown", false);
                }}
                options={[
                  { value: "top", label: "Над шапкой" },
                  { value: "section", label: "Между разделами" },
                  { value: "inline", label: "Внутри статьи" },
                  { value: "video", label: "Видео" },
                ]}
              />
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.paid}
                  onChange={(e) => patch("paid", e.target.checked)}
                />
                Платное размещение (метка «Реклама»)
              </label>
            </div>
          </fieldset>
          <fieldset disabled={busy} id="campaign-section-assets" tabIndex={-1}>
            <legend>
              <h2>Материалы</h2>
            </legend>
            <p className="mb-4 text-sm">
              JPG, PNG, WebP, AVIF, GIF, MP4 H.264 · до 4 МБ · видео до 30
              секунд. Оригиналы сохраняются. Для GIF создаётся статичная версия.
              Перед публикацией проверьте права, читаемость и отсутствие
              вспышек.
            </p>
            <div className="campaign-fields">
              {(
                [
                  "desktopAssetId",
                  "mobileAssetId",
                  "posterAssetId",
                  "captionAssetId",
                ] as const
              ).map((key, i) => (
                <AssetPicker
                  key={key}
                  role={key}
                  label={
                    [
                      "Основной материал",
                      "Мобильная версия",
                      "Постер видео",
                      "Субтитры · WebVTT",
                    ][i]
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
              <label className="flex gap-3 items-center">
                <input
                  type="checkbox"
                  checked={data.meaningfulAudio}
                  onChange={(e) => patch("meaningfulAudio", e.target.checked)}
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
            </div>
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-destination"
            tabIndex={-1}
          >
            <legend>
              <h2>Ссылка</h2>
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
                Проверить ссылку: {data.destination}
              </TextLink>
            )}
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-placement"
            tabIndex={-1}
          >
            <legend>
              <h2>Размещение и аудитория</h2>
            </legend>
            <p className="mb-4 text-sm">
              До двух рекламных блоков на страницу, одна кампания — один блок.
              Сначала учитывается приоритет, затем дата начала и ID. В скрытых
              разделах и коротких статьях места могут быть недоступны.
            </p>
            <div className="campaign-checks">
              {(["home", "article", "category", "other"] as const).map(
                (page) => (
                  <label key={page}>
                    <input
                      type="checkbox"
                      checked={data.pages.includes(page)}
                      onChange={(e) => {
                        if (e.target.checked) setPreviewPage(page);
                        patch(
                          "pages",
                          e.target.checked
                            ? [...data.pages, page]
                            : data.pages.filter((v) => v !== page),
                        );
                      }}
                    />
                    {
                      {
                        home: "Главная",
                        article: "Статьи",
                        category: "Категории",
                        other: "Другие страницы",
                      }[page]
                    }
                  </label>
                ),
              )}
            </div>
            <div className="ad-section-heading">
              <h3>Места размещения</h3>
            </div>
            <div
              className="campaign-placement-modes"
              role="group"
              aria-label="Способ выбора мест"
            >
              <label>
                <input
                  type="radio"
                  name="placementMode"
                  checked={!automatic}
                  onChange={() => setAutomatic(false)}
                />
                Вручную
              </label>
              <label>
                <input
                  type="radio"
                  name="placementMode"
                  checked={automatic}
                  onChange={() => {
                    setAutomatic(true);
                    patch("slots", recommend(data));
                  }}
                />
                Автоматически
              </label>
            </div>
            <p className="ad-note">
              Вручную выберите одно или несколько мест. Автоматический выбор
              учитывает текущую занятость совместимых позиций; место не
              резервируется.
            </p>
            <div className="campaign-placement-groups">
              {[
                ["top", "Над шапкой"],
                ["home:", "Главная"],
                ["article:", "Статьи"],
              ].map(([prefix, label]) => (
                <section key={prefix}>
                  <h3>{label}</h3>
                  <div className="campaign-checks campaign-placement-options">
                    {slots
                      .filter((slot) => slot.value.startsWith(prefix))
                      .map((slot) => (
                        <label key={slot.value}>
                          <SlotThumbnail slot={slot.value} />
                          <input
                            type="checkbox"
                            aria-label={slot.label}
                            checked={data.slots.includes(slot.value)}
                            disabled={
                              automatic ||
                              (!data.slots.includes(slot.value) &&
                                (!slot.available ||
                                  !compatible(data.format, slot.value) ||
                                  (slot.value.startsWith("home:") &&
                                    !data.pages.includes("home")) ||
                                  (slot.value.startsWith("article:") &&
                                    !data.pages.includes("article"))))
                            }
                            onChange={(e) =>
                              patch(
                                "slots",
                                e.target.checked
                                  ? [...data.slots, slot.value]
                                  : data.slots.filter((v) => v !== slot.value),
                              )
                            }
                          />
                          <span>
                            {slot.label}
                            <small>
                              {!slot.available
                                ? "Скрыто или недоступно"
                                : !compatible(data.format, slot.value)
                                  ? "Не соответствует формату"
                                  : (slot.value.startsWith("home:") &&
                                        !data.pages.includes("home")) ||
                                      (slot.value.startsWith("article:") &&
                                        !data.pages.includes("article"))
                                    ? "Выберите этот тип страницы"
                                    : `Активных / запланированных: ${slot.count}`}
                            </small>
                          </span>
                        </label>
                      ))}
                  </div>
                </section>
              ))}
            </div>
            <details className="py-4">
              <summary>Ограничить категориями или статьями</summary>
              <p className="my-3 text-sm">
                Пустые списки означают все материалы. Если заполнены оба списка,
                должны совпасть оба условия.
              </p>
              <div className="campaign-checks">
                {categories.map((category) => (
                  <label key={category}>
                    <input
                      type="checkbox"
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
                    <input
                      type="checkbox"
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
          </fieldset>
          <fieldset
            disabled={busy}
            id="campaign-section-schedule"
            tabIndex={-1}
          >
            <legend>
              <h2>Расписание · UTC</h2>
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
                  <input
                    type="checkbox"
                    checked={data.countdown}
                    onChange={(e) => patch("countdown", e.target.checked)}
                  />
                  Показывать отсчёт до фактического окончания
                </label>
              )}
            </div>
            <p className="mt-3 text-sm">
              Начало включительно, окончание исключительно. После окончания
              новые показы прекращаются; открытый блок сохраняет своё место.
            </p>
          </fieldset>
          <fieldset disabled={busy} id="campaign-section-review" tabIndex={-1}>
            <legend>
              <h2>Проверка</h2>
            </legend>
            <dl className="ad-details campaign-review-summary">
              {[
                ["Кампания", data.name || "Не указано", "identity"],
                ["Рекламодатель", data.advertiser || "Не указано", "identity"],
                ["Формат", FORMAT_LABELS[data.format], "identity"],
                ["Ссылка", data.destination || "Не указано", "destination"],
                [
                  "Размещения",
                  data.slots
                    .map((s) => slots.find((x) => x.value === s)?.label || s)
                    .join("; ") || "Не выбрано",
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
                      size="sm"
                      variant="text"
                      onClick={() => goSection(section)}
                    >
                      Изменить: {label.toLowerCase()}
                    </Button>
                  </dd>
                </div>
              ))}
            </dl>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={data.creativeReviewed}
                onChange={(e) => patch("creativeReviewed", e.target.checked)}
              />
              Проверены права, читаемость на ПК и телефоне, отсутствие вспышек и
              синхронные субтитры для значимого звука.
            </label>
            <ul className="my-4 list-disc pl-5 text-sm">
              {readiness.map((reason) => (
                <li key={reason}>
                  <Button
                    variant="text"
                    size="sm"
                    onClick={() => goSection(readinessSection(reason))}
                  >
                    {adMessage(reason)}
                  </Button>
                </li>
              ))}
            </ul>
          </fieldset>
        </form>
        <aside
          className="campaign-preview-column"
          aria-label="Предпросмотр и готовность кампании"
        >
          <section className="ad-panel">
            <header className="ad-section-heading">
              <h2>Предпросмотр</h2>
              <div className="ad-periods">
                <Button
                  variant="pill"
                  size="sm"
                  aria-pressed={width === 1024}
                  onClick={() => setWidth(1024)}
                >
                  ПК
                </Button>
                <Button
                  variant="pill"
                  size="sm"
                  aria-pressed={width === 375}
                  onClick={() => setWidth(375)}
                >
                  Телефон
                </Button>
              </div>
            </header>
            <PlacementPreview
              data={data}
              assets={assets}
              slots={slots}
              page={previewPage}
              width={width}
              automatic={automatic}
              disabled={busy || !!uploads}
              onPage={setPreviewPage}
              onToggle={(slot) =>
                patch(
                  "slots",
                  data.slots.includes(slot)
                    ? data.slots.filter((s) => s !== slot)
                    : [...data.slots, slot],
                )
              }
            />
            {desktop && (
              <details className="ad-measurement-details">
                <summary>Материал · текущие изменения</summary>
                <p className="text-sm">
                  Сохраните черновик, чтобы обновить предпросмотр на сайте.
                </p>
                <div className="overflow-auto">
                  <div style={{ width, maxWidth: "100%" }}>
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
                  </div>
                </div>
              </details>
            )}
          </section>
          <details className="ad-panel campaign-saved-preview">
            <summary>Сохранённый черновик на сайте</summary>
            {saved ? (
              <>
                <p className="my-3 text-sm">
                  Учитываются другие кампании и ограничение страницы. Время
                  предпросмотра — текущее или начало кампании, если оно позже.
                </p>
                <Select
                  label="Страница предпросмотра"
                  value={savedPreviewPage}
                  onChange={setSavedPreviewPage}
                  options={[
                    { value: "home", label: "Главная" },
                    { value: "article", label: "Статья" },
                  ]}
                />
                {dirty && (
                  <p className="ad-note">
                    Предпросмотр сайта не включает несохранённые изменения.
                  </p>
                )}
                <div className="flex flex-wrap gap-3 py-3">
                  <ButtonLink
                    variant="secondary"
                    target="_blank"
                    href={`/admin/advertising/preview?id=${saved.id}`}
                  >
                    Открыть главную
                  </ButtonLink>
                  <ButtonLink
                    variant="secondary"
                    target="_blank"
                    href={`/admin/advertising/preview?id=${saved.id}&page=article`}
                  >
                    Открыть статью
                  </ButtonLink>
                </div>
                <ResponsivePreview width={width}>
                  <iframe
                    key={`${saved.version}-${width}-${savedPreviewPage}`}
                    title={`Сохранённая кампания: ${savedPreviewPage === "home" ? "главная" : "статья"}`}
                    src={`/admin/advertising/preview?id=${saved.id}&page=${savedPreviewPage}`}
                    width={width}
                    height={900}
                    style={{ maxWidth: "none" }}
                  />
                </ResponsivePreview>
              </>
            ) : (
              <p className="py-4">
                Сохраните черновик для предпросмотра размещения.
              </p>
            )}
          </details>
          <section className="ad-panel campaign-readiness">
            <h3>Готовность к публикации</h3>
            <p>
              {readiness.length
                ? `Пунктов для проверки: ${readiness.length}`
                : "Готово к проверке и публикации"}
            </p>
            <ul>
              {readiness.map((reason) => (
                <li key={reason}>
                  <Button
                    variant="text"
                    size="sm"
                    onClick={() => goSection(readinessSection(reason))}
                  >
                    {adMessage(reason)}
                  </Button>
                </li>
              ))}
            </ul>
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
