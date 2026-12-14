"use client";

import { EditorialIcon, iconForRoute } from "@/shared/components/public/EditorialIcon";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { AdminLayout } from "@/features/admin/components/AdminLayout";
import { LayoutSectionPreview } from "./LayoutSectionPreview";
import { TypographySettings } from "./TypographySettings";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  Eye,
  EyeOff,
  GripVertical,
  Maximize,
  Monitor,
  Plus,
  Redo2,
  RefreshCw,
  Smartphone,
  Tablet,
  Undo2,
  LayoutTemplate,
  Save,
  Send,
  Type,
  Link2,
  Layers,
  Trash2,
} from "lucide-react";
import {
  Button,
  ConfirmDialog,
  Pill,
  Select,
  TextLink,
} from "@/shared/components/ui";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { configureNavigation } from "@/shared/config/navigation";
import {
  SECTION_REGISTRY,
  LAYOUT_VARIANTS,
  createSection,
  defaultLayout,
  sectionAllowed,
  sectionName,
  sectionTypes,
  type LayoutInventory,
  type SectionConfig,
  type SectionType,
  type SitePageLayout,
} from "../lib/registry";
import { PAGE_REGISTRY, pageDefinition } from "../lib/pages";
import { availableDefault, resolveLayout } from "../lib/resolve";
import { canInsertAd, invalidAdGaps } from "../lib/ad-gaps";
import { workingReducer, layoutFingerprint } from "../lib/working-history";
import { mutateLayoutAction } from "../server/actions";
import type { LayoutState } from "../server/store";
import { LayoutChoices, TextField } from "./LayoutChoices";
import { listLayoutPresets, saveLayoutPreset } from "../server/presets";
import { SectionInspector } from "./SectionInspector";
type Revision = {
  id: string;
  version: number;
  actor: string;
  summary: string;
  createdAt: Date;
};
type Confirmation =
  | { kind: "publish" }
  | { kind: "rollback"; revisionId: string }
  | { kind: "leave"; href: string }
  | { kind: "reset"; layout: SitePageLayout; label: string };
export function LayoutEditor({
  state: initial,
  inventory,
  schemaReady,
  initialView = "layout",
  navigation,
}: {
  state: LayoutState;
  inventory: LayoutInventory;
  schemaReady: boolean;
  initialView?: string;
  navigation: import("@/shared/config/navigation").PublicNavigationItem[];
  revisions: Revision[];
  historyOffset: number;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [working, dispatch] = useReducer(workingReducer, {
    past: [],
    present: initial.draft,
    future: [],
  });
  const draft = working.present;
  const setDraft = (
    update: SitePageLayout | ((current: SitePageLayout) => SitePageLayout),
  ) => dispatch({ type: "change", update });
  const [selected, setSelected] = useState(draft.sections[0]?.id);

  const [message, setMessage] = useState("");
  const [mutationKind, setMutationKind] = useState<"save" | "publish" | "rollback" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [conflicted, setConflicted] = useState(false);
  const [summary, setSummary] = useState("");
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const [library, setLibrary] = useState<{
    index: number;
    type: SectionType;
    variant: string;
  } | null>(null);
  const [mode, setMode] = useState<
    "working" | "saved" | "published" | "default"
  >("working");
  const [previewWidth, setPreviewWidth] = useState(1440);
  const [previewHealth, setPreviewHealth] = useState(0);
  const [previewKey, setPreviewKey] = useState(0);
  const [presets, setPresets] = useState<
    Awaited<ReturnType<typeof listLayoutPresets>>
  >([]);
  const [presetName, setPresetName] = useState("");
  const [presetOpen, setPresetOpen] = useState(false);
  const [changingLayout, setChangingLayout] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    listLayoutPresets(initial.draft.pageKey).then((data) => {
      if (alive) setPresets(data);
    });
    return () => {
      alive = false;
    };
  }, [initial.draft.pageKey]);
  const [studioView, setStudioView] = useState(initialView);

  const [mobilePanel, setMobilePanel] = useState("preview");
  const [full, setFull] = useState(false);
  const iframe = useRef<HTMLIFrameElement>(null);
  const fullscreen = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const page = pageDefinition(draft.pageKey);
  const baseline = useMemo(
    () => availableDefault(defaultLayout(draft.pageKey), inventory),
    [draft.pageKey, inventory],
  );
  const dirty = layoutFingerprint(draft) !== layoutFingerprint(state.draft);
  const unpublished =
    layoutFingerprint(state.draft) !== layoutFingerprint(state.published);
  const locked = busy || !schemaReady;
  const selectedSection =
    draft.sections.find((s) => s.id === selected) ?? draft.sections[0];
  const resolved = useMemo(
    () => resolveLayout(draft, inventory),
    [draft, inventory],
  );
  const ordered = draft.sections.toSorted((a, b) => a.order - b.order);
  const visible = resolved.filter(s=>s.config.enabled && s.available).map(s=>s.config);
  const invalidGaps = invalidAdGaps(visible);
  const canAddAfter = (section:SectionConfig) => {
    const position=visible.indexOf(section);
    return draft.pageKey==="home" && position>=0 &&
      canInsertAd(section,visible[position+1]);
  };
  const current =
    mode === "working"
      ? draft
      : mode === "saved"
        ? state.draft
        : mode === "published"
          ? state.published
          : baseline;
  const previewPayload = JSON.stringify({
    type: "journal-layout-update",
    layout: current,
    selected,
    editing: mode === "working",
  });
  const sendPreview = useCallback(
    (scrollTo?: string) =>
      iframe.current?.contentWindow?.postMessage(
        { ...JSON.parse(previewPayload), scrollTo },
        location.origin,
      ),
    [previewPayload],
  );
  useEffect(() => {
    sendPreview();
  }, [sendPreview]);
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== iframe.current?.contentWindow
      )
        return;
      if (e.data?.type === "journal-layout-ready") sendPreview();
      if (
        e.data?.type === "layout-preview-health" &&
        Number.isInteger(e.data.brokenImages)
      )
        setPreviewHealth(e.data.brokenImages);
      if (
        e.data?.type === "journal-layout-select" &&
        draft.sections.some((s) => s.id === e.data.id)
      ) {
        setSelected(e.data.id);
        setMobilePanel("inspector");
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [draft.sections, sendPreview]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => {
      if (!leaving.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest<HTMLAnchorElement>(
        "a[href]",
      );
      if (
        !a ||
        a.target === "_blank" ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        a.hash ||
        a.origin !== location.origin
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      setConfirm({ kind: "leave", href: a.href });
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  useEffect(() => {
    const dialog = fullscreen.current;
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    if (full) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (dialog.open) dialog.close();
    return () => {
      document.body.style.overflow = overflow;
      if (full) {
        dialog.close();
        previous?.focus();
      }
    };
  }, [full]);
  function patch(value: Partial<SectionConfig>) {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === selectedSection.id ? { ...s, ...value } : s,
      ),
    }));
    setMode("working");
    setError("");
  }
  function choose(id: string) {
    setSelected(id);
    setMobilePanel("inspector");
    sendPreview(id);
  }
  function removeSection(id:string) {
    const sections=ordered.filter(s=>s.id!==id).map((s,order)=>({...s,order}));
    setDraft({...draft,sections});
    if(selectedSection.id===id)setSelected(sections[0].id);
    setMode("working");
    setMessage("Раздел удалён. Его можно восстановить кнопкой отмены.");
  }
  function addAd(index:number) {
    if(locked || ordered.length>=40 || !canAddAfter(ordered[index]))return;
    const section=createSection("adPlacement",index+1,crypto.randomUUID());
    const sections=[...ordered];
    sections.splice(index+1,0,section);
    setDraft({...draft,automaticAds:false,sections:sections.map((s,order)=>({...s,order}))});
    setSelected(section.id);
    setMode("working");
    setMessage("Рекламное место добавлено. Позиции задаются вручную.");
  }
  function reorder(id: string, index: number) {
      const sections = [...ordered];
      const from = sections.findIndex((s) => s.id === id);
      if (from < 0 || index < 0 || index >= sections.length) return;
      const [moved] = sections.splice(from, 1);
      sections.splice(index, 0, moved);
      const next={...draft, sections:sections.map((s,order)=>({...s,order}))};
      const gaps=invalidAdGaps(resolveLayout(next,inventory).filter(s=>s.config.enabled&&s.available).map(s=>s.config));
      if(gaps.some(g=>!invalidGaps.some(old=>old.id===g.id))){
        setError("Разместите рекламу между разделами, не разрывая вступление и блок о журнале.");
        return;
      }
      setError("");
      setDraft(next);
    setMode("working");
  }
  function openLibrary(index: number) {
    const type = sectionTypes.find(
      (t) =>
        t !== "events" && t !== "adPlacement" &&
        sectionAllowed(draft.pageKey, t) &&
        SECTION_REGISTRY[t].available(inventory) &&
        (SECTION_REGISTRY[t].repeatable ||
          !draft.sections.some((s) => s.type === t)),
    );
    setChangingLayout(null);
    if (type)
      setLibrary({ index, type, variant: SECTION_REGISTRY[type].variants[0] });
  }
  function insert() {
    if (!library) return;
    const adSettings = library.type === "adPlacement" || library.variant === "withAd" ? {automaticAds:false} : {};
    if (changingLayout) {
      setDraft({
        ...draft, ...adSettings,
        sections: draft.sections.map((s) =>
          s.id === changingLayout ? { ...s, variant: library.variant } : s,
        ),
      });
      setChangingLayout(null);
      setLibrary(null);
      return;
    }
    const section = {
      ...createSection(library.type, library.index, crypto.randomUUID()),
      variant: library.variant,
    };
    const sections = [...ordered];
    sections.splice(library.index, 0, section);
    setDraft({
      ...draft, ...adSettings,
      sections: sections.map((s, order) => ({ ...s, order })),
    });
    setSelected(section.id);
    setLibrary(null);
    setMode("working");
    setMobilePanel("inspector");
  }
  async function mutate(
    kind: "save" | "publish" | "rollback",
    revisionId?: string,
  ) {
    if (locked || conflicted) return;
    setMutationKind(kind);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const input =
        kind === "save"
          ? { kind, expectedVersion: state.version, config: draft }
          : {
              kind,
              pageKey: draft.pageKey,
              expectedVersion: state.version,
              summary:
                summary ||
                (kind === "rollback"
                  ? "Восстановить предыдущую публикацию"
                  : `Изменение макета: ${page.label}`),
              ...(revisionId ? { revisionId } : {}),
            };
      const result = await mutateLayoutAction(input);
      if (!result.ok) {
        setError(result.message);
        setConflicted(result.code === "conflict");
        return;
      }
      setState(result.state);
      dispatch({ type: "reset", layout: result.state.draft });
      setMessage(result.message);
      setConfirm(null);
      setSummary("");
    } catch {
      setError(
        "Запрос не завершён. Изменения сохранены в редакторе. Повторите попытку.",
      );
    } finally {
      setBusy(false);
    }
  }
  function changePage(key: string) {
    const href = `/admin/site-layout?page=${encodeURIComponent(key)}`;
    if (dirty) setConfirm({ kind: "leave", href });
    else router.push(href);
  }
  function selectVersion(value: string) {
    const layout =
      value === "default"
        ? baseline
        : value === "published"
          ? state.published
          : state.draft;
    setConfirm({
      kind: "reset",
      layout,
      label:
        value === "default"
          ? "default layout"
          : value === "published"
            ? "published layout"
            : "saved draft",
    });
  }
  const preview = (
    <div
      className="composer-preview-surface"
      tabIndex={0}
      role="region"
      aria-label="Предпросмотр страницы"
    >
      <ResponsivePreview
        width={previewWidth}
        height={previewWidth > 1000 ? 2000 : 1100}
      >
        <iframe
          ref={iframe}
          title={`${page.label} live preview`}
          src={`/admin/site-layout/preview?page=${encodeURIComponent(draft.pageKey)}&refresh=${previewKey}`}
          onLoad={() => sendPreview()}
          style={{
            width: previewWidth,
            height: previewWidth > 1000 ? 2000 : 1100,
          }}
        />
      </ResponsivePreview>
    </div>
  );
  const protectedSection = ["hero", "coverInterview", "pageContent"].includes(
    selectedSection.type,
  );
  return (
    <AdminLayout
      title={
        studioView === "typography"
          ? "Типографика"
          : studioView === "navigation"
            ? "Навигация сайта"
            : "Макет сайта"
      }
      context={
        <nav
          className="article-library-tabs studio-nav"
          aria-label="Макет сайта"
        >
          {(
            [
              ["layout", "Макет страниц", LayoutTemplate],
              ["typography", "Типографика", Type],
              ["navigation", "Навигация", Link2],
            ] as const
          ).map(([key, label, Icon]) => (
            <Button
              key={key}
              variant="text"
              size="sm"
              aria-current={studioView === key ? "page" : undefined}
              onClick={() => setStudioView(key)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Button>
          ))}
        </nav>
      }
      action={
        <div className="composer-save">
          <Pill tone={dirty || unpublished ? "warning" : "neutral"}>
            {dirty
              ? "Есть изменения"
              : unpublished
                ? "Черновик сохранён"
                : state.publishedAt
                  ? "Опубликовано"
                  : "Исходный макет"}
          </Pill>

          <Button
            size="sm"
            variant="secondary"
            disabled={locked || !dirty || conflicted}
            isLoading={busy && mutationKind === "save"}
            loadingLabel="Сохранение"
            feedback={mutationKind === "save" ? error ? "error" : message && !dirty ? "success" : "idle" : "idle"}
            feedbackLabel={error || message}
            onClick={() => void mutate("save")}
          >
            <Save size={16} aria-hidden="true" /> Сохранить черновик
          </Button>
          <Button
            size="sm"
            disabled={locked || dirty || !unpublished || conflicted}
            isLoading={busy && mutationKind === "publish"}
            loadingLabel="Публикация"
            feedback={mutationKind === "publish" ? error ? "error" : message && !unpublished ? "success" : "idle" : "idle"}
            feedbackLabel={error || message}
            onClick={() => setConfirm({ kind: "publish" })}
          >
            <Send size={16} aria-hidden="true" /> Опубликовать
          </Button>
        </div>
      }
    >
      <div className="composer studio" data-view={studioView}>
        {!schemaReady && (
          <p className="editor-alert" role="alert">
            Хранилище макетов не подключено. Требуется миграция.
          </p>
        )}
        <div
          className="studio-workspace-toolbar"
          hidden={studioView !== "layout"}
        >
          <div className="studio-toolbar-start">
            <Select
              ariaLabel="Страница"
              value={draft.pageKey}
              onChange={changePage}
              disabled={busy}
              options={PAGE_REGISTRY.map((p) => ({
                value: p.key,
                label: p.label,
              }))}
            />
            <Select
              id="saved-layouts"
              ariaLabel="Макеты"
              value=""
              icon={<Layers size={16} />}
              onChange={(id) => {
                if (id === "default") selectVersion("default");
                else if (id === "save") setPresetOpen(true);
                else if (
                  id === "saved" ||
                  id === "published" ||
                  id === "working"
                )
                  setMode(id);
                else {
                  const preset = presets.find((p) => p.id === id);
                  if (preset)
                    setConfirm({
                      kind: "reset",
                      layout: preset.config,
                      label: preset.name,
                    });
                }
              }}
              options={[
                { value: "", label: "Макеты" },
                { value: "default", label: "Исходный макет" },
                { value: "save", label: "Сохранить как макет…" },
                { value: "working", label: "Рабочий макет" },
                { value: "saved", label: "Сохранённый черновик" },
                { value: "published", label: "Опубликованная версия" },
                ...presets.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label="Отменить изменение макета"
              disabled={locked || !working.past.length}
              onClick={() => dispatch({ type: "undo" })}
            >
              <Undo2 size={18} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Повторить изменение"
              disabled={locked || !working.future.length}
              onClick={() => dispatch({ type: "redo" })}
            >
              <Redo2 size={18} />
            </Button>
          </div>
          <div className="composer-preview-toolbar">
            <div role="group" aria-label="Размер экрана">
              {(
                [
                  [1440, "Компьютер", Monitor],
                  [768, "Планшет", Tablet],
                  [375, "Телефон", Smartphone],
                ] as const
              ).map(([width, label, Icon]) => (
                <Button
                  key={width}
                  size="icon"
                  variant="tertiary"
                  aria-label={label}
                  aria-pressed={previewWidth === width}
                  onClick={() => setPreviewWidth(width)}
                >
                  <Icon size={17} />
                </Button>
              ))}
              <Button
                size="icon"
                variant="tertiary"
                aria-label="Обновить предпросмотр"
                onClick={() => setPreviewKey((v) => v + 1)}
              >
                <RefreshCw size={16} />
              </Button>
              <Button
                size="icon"
                variant="tertiary"
                aria-label="На весь экран"
                onClick={() => setFull(true)}
              >
                <Maximize size={16} />
              </Button>
            </div>
          </div>
          <span className="studio-width">{previewWidth} px</span>
        </div>
        <div role="status" className="composer-feedback">
          {message}
        </div>
        {error && (
          <p className="editor-alert" role="alert">
            {error}{" "}
            {conflicted && (
              <TextLink
                href={`/admin/site-layout?page=${encodeURIComponent(draft.pageKey)}`}
              >
                Загрузить актуальный макет
              </TextLink>
            )}
          </p>
        )}
        <div
          className="composer-mobile-tabs"
          hidden={studioView !== "layout"}
          role="group"
          aria-label="Панели редактора"
        >
          {["structure", "preview", "inspector"].map((value) => (
            <Button
              key={value}
              size="sm"
              variant="secondary"
              aria-pressed={mobilePanel === value}
              onClick={() => setMobilePanel(value)}
            >
              {
                {
                  structure: "Разделы",
                  preview: "Предпросмотр",
                  inspector: "Настройки",
                }[value]
              }
            </Button>
          ))}
        </div>
        <div
          className="composer-grid"
          data-panel={mobilePanel}
          hidden={studioView !== "layout"}
        >
          <section
            className="composer-panel composer-structure"
            aria-label="Структура страницы"
          >
            <div className="composer-panel-heading">
              <h2>
                Разделы <small>{ordered.length}</small>
              </h2>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Добавить раздел"
                disabled={locked || draft.sections.length >= 40}
                onClick={() => openLibrary(ordered.length)}
              >
                <Plus size={17} />
              </Button>
            </div>
            {draft.pageKey === "home" && <fieldset className="composer-ad-settings"><legend>Рекламные позиции</legend>
              <label><Checkbox checked={draft.headerAd !== false} disabled={locked} onChange={e=>{setMode("working");setDraft({...draft,headerAd:e.target.checked});}} />Над шапкой главной</label>
              <label><Checkbox checked={draft.automaticAds !== false} disabled={locked} onChange={e=>{setMode("working");setDraft({...draft,automaticAds:e.target.checked});}} />Автоматически после разделов</label>
              <p>До двух баннеров на странице, включая верхний. Добавьте рекламу между разделами для ручного размещения. Между вступлением и блоком о журнале реклама недоступна.</p>
              {invalidGaps.length>0&&<p role="alert">Переместите рекламу между двумя видимыми разделами или удалите лишнее место.</p>}
            </fieldset>}
            <ol className="composer-section-list">
              {ordered.map((s, index) => (
                <li key={s.id}>
                  <div
                    className={`composer-section-row ${selectedSection.id === s.id ? "is-selected" : ""} ${!s.enabled ? "is-hidden" : ""}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!locked)
                        reorder(e.dataTransfer.getData("text/plain"), index);
                    }}
                  >
                    <Button
                      className="composer-drag"
                      size="icon"
                      variant="tertiary"
                      draggable={!locked}
                      disabled={locked}
                      aria-label={`Перетащить: ${sectionName(s)}`}
                      title="Alt + ↑ / ↓ — переместить раздел"
                      onKeyDown={(event) => {
                        if (event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
                          event.preventDefault();
                          reorder(s.id, Math.max(0, Math.min(ordered.length - 1, index + (event.key === "ArrowUp" ? -1 : 1))));
                        }
                      }}
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", s.id)
                      }
                    >
                      <GripVertical size={14} />
                    </Button>
                    <LayoutSectionPreview layout={draft} section={s} />
                    <Button
                      className="composer-select"
                      variant="tertiary"
                      aria-pressed={selectedSection.id === s.id}
                      onClick={() => choose(s.id)}
                    >
                      <span>
                        <strong>{sectionName(s)}</strong>
                        <small>{LAYOUT_VARIANTS[s.variant].label}</small>
                      </span>
                    </Button>
                    <div className="composer-row-controls">
                      <Button
                        size="icon"
                        variant="tertiary"
                        disabled={locked || s.type === "pageContent"}
                        aria-label={`${s.enabled ? "Скрыть" : "Показать"} ${sectionName(s)}`}
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            sections: d.sections.map((c) =>
                              c.id === s.id ? { ...c, enabled: !c.enabled } : c,
                            ),
                          }))
                        }
                      >
                        {s.enabled ? <Eye size={15} /> : <EyeOff size={15} />}
                      </Button>
                    </div>
                  </div>
                  {canAddAfter(s) && <Button size="sm" variant="ghost" className="composer-gap-action"
                    aria-label={`Добавить рекламу после: ${sectionName(s)}`}
                    disabled={locked || ordered.length>=40} onClick={()=>addAd(index)}>
                    <Plus size={14}/>Добавить рекламу
                  </Button>}
                  {s.type==="adPlacement" && <Button size="sm" variant="ghost" className="composer-gap-action"
                    disabled={locked || ordered.length===1} onClick={()=>removeSection(s.id)}>
                    <Trash2 size={14}/>Удалить рекламу
                  </Button>}
                </li>
              ))}
            </ol>
            <div className="composer-panel-footer">
              {draft.sections.filter((s) => s.enabled).length} видимых ·{" "}
              {draft.sections.filter((s) => !s.enabled).length} скрытых
              <Button
                size="sm"
                variant="tertiary"
                disabled={locked || draft.sections.length >= 40}
                onClick={() => openLibrary(ordered.length)}
              >
                <Plus size={14} />
                Добавить раздел
              </Button>
            </div>
          </section>
          <section
            className="composer-panel composer-preview"
            aria-label="Интерактивный предпросмотр сайта"
          >
            <div className="studio-canvas-tools">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setFull(true)}
              >
                <Maximize size={16} aria-hidden="true" />
                Развернуть предпросмотр
              </Button>
            </div>
            {previewHealth > 0 && (
              <p className="editor-alert" role="status">
                Предпросмотр обнаружил {previewHealth} недоступных изображений.
                Проверьте перед публикацией.
              </p>
            )}
            {!full && preview}
            {mode !== "working" && (
              <div className="composer-panel-footer">
                Предпросмотр
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => selectVersion(mode)}
                >
                  Применить макет
                </Button>
              </div>
            )}
          </section>
          <fieldset
            disabled={locked}
            id="composer-inspector"
            className="composer-panel composer-inspector"
            aria-label="Настройки раздела"
          >
            <SectionInspector
              key={selectedSection.id}
              section={selectedSection}
              onChangeLayout={() => {
                setChangingLayout(selectedSection.id);
                setLibrary({
                  index: ordered.findIndex((s) => s.id === selectedSection.id),
                  type: selectedSection.type,
                  variant: selectedSection.variant,
                });
              }}

              inventory={inventory}
              patch={patch}
              canDuplicate={
                selectedSection.type !== "adPlacement" && SECTION_REGISTRY[selectedSection.type].repeatable &&
                draft.sections.length < 40
              }
              canRemove={!protectedSection && draft.sections.length > 1}
              duplicate={() => {
                const section = {
                  ...structuredClone(selectedSection),
                  id: crypto.randomUUID(),
                  order: draft.sections.length,
                };
                setDraft({ ...draft, sections: [...ordered, section] });
                setSelected(section.id);
              }}
              remove={() => removeSection(selectedSection.id)}
            />
          </fieldset>
        </div>
        <div className="composer-utilities" hidden={studioView === "layout"}>
          {draft.pageKey !== "home" && studioView === "typography" && (
            <TextLink href="/admin/site-layout?view=typography">
              Настроить шрифты сайта на главной странице
            </TextLink>
          )}
          {draft.pageKey === "home" && (
            <fieldset disabled={locked} hidden={studioView !== "typography"}>
              <TypographySettings
                value={draft.typography}
                onChange={(typography) => setDraft({ ...draft, typography })}
                article={inventory.articles[0]}
                hero={
                  draft.sections.find((s) => s.type === "hero")?.copy.title ||
                  "The stories behind beauty."
                }
                info={
                  draft.sections.find((s) => s.type === "aboutMagazine")?.copy
                    .description || "Beauty Professionals Magazine"
                }
              />
            </fieldset>
          )}
          <section
            className="studio-navigation"
            hidden={studioView !== "navigation"}
          >
            <div className="studio-navigation-controls">
              <h2>Навигация сайта <HelpPopover title="Публикация навигации">Настройки меню публикуются вместе с главной страницей. Здесь доступны реальные страницы; журнал появляется после загрузки выпуска.</HelpPopover></h2>
              {draft.pageKey === "home" ? (
                <>
                  {navigation.map((item) => <label key={item.href}>
                    <Checkbox disabled={locked} checked={configureNavigation(navigation,draft).some(link=>link.href===item.href)} onChange={(event)=>setDraft({...draft, navigationRoutes:event.target.checked ? [...configureNavigation(navigation,draft).map(link=>link.href),item.href] : configureNavigation(navigation,draft).filter(link=>link.href!==item.href).map(link=>link.href)})} />
                    <EditorialIcon name={iconForRoute(item.href)} size={20} />{item.name}
                  </label>)}
                  <h3>Категории в меню</h3>
                  {navigation.find(item=>item.href==="/articles")?.children?.filter(item=>item.href!=="/archive").map(category=><div key={category.href} className="navigation-category-choice">
                    {[category,...(category.children || [])].map((item,index)=><label key={item.href} className={index ? "navigation-subcategory-choice" : ""}>
                      <Checkbox disabled={locked} checked={!draft.hiddenCategoryPaths?.includes(item.href)} onChange={event=>setDraft({...draft, hiddenCategoryPaths:event.target.checked ? (draft.hiddenCategoryPaths || []).filter(path=>path!==item.href) : [...(draft.hiddenCategoryPaths || []),item.href]})}/>
                      <EditorialIcon name={iconForRoute(item.href)} size={18} />{item.name}
                    </label>)}
                  </div>)}
                </>
              ) : (
                <p>
                  <TextLink href="/admin/site-layout">
                    Навигация настраивается на главной
                  </TextLink>
                </p>
              )}
            </div>
            <div className="studio-navigation-preview">
              <h2>Предпросмотр меню</h2>
              <strong>Velvet</strong>
              <nav aria-label="Предпросмотр навигации">
                {configureNavigation(navigation,draft)
                  .map((item) => (
                    <div key={item.href}>
                      <TextLink href={item.href}>{item.name}</TextLink>
                      {item.children?.length ? (
                        <ul>
                          {item.children.map((child) => (
                            <li key={child.href}>
                              <TextLink href={child.href}>
                                {child.name}
                              </TextLink>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
              </nav>
            </div>
          </section>
        </div>
        <details className="workspace-disclosure">
          <summary>Проверка содержимого</summary>
          {resolved.filter((s) => s.config.enabled).flatMap((s) => s.warnings)
            .length ? (
            <ul>
              {resolved
                .filter((s) => s.config.enabled)
                .flatMap((s) =>
                  s.warnings.map((w, i) => (
                    <li key={`${s.config.id}-${i}`}>
                      {sectionName(s.config)}: {w}
                    </li>
                  )),
                )}
            </ul>
          ) : (
            <p>Все включённые разделы готовы.</p>
          )}
        </details>
        <ConfirmDialog
          open={presetOpen}
          title="Сохранить макет"
          description="Макет можно будет использовать снова."
          confirmLabel="Сохранить"
          cancelLabel="Отмена"
          intent="primary"
          isPending={busy}
          error={error}
          onCancel={() => setPresetOpen(false)}
          onConfirm={async () => {
            setBusy(true);
            try {
              const result = await saveLayoutPreset({
                name: presetName,
                config: structuredClone(draft),
              });
              if (result.preset) {
                setPresets([result.preset, ...presets]);
                setPresetOpen(false);
                setPresetName("");
                setError("");
              } else setError(result.error || "Не удалось сохранить");
            } catch {
              setError("Не удалось сохранить макет.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <TextField
            label="Название макета"
            value={presetName}
            maxLength={80}
            onChange={setPresetName}
          />
        </ConfirmDialog>
        <ConfirmDialog
          open={Boolean(library)}
          title={changingLayout ? "Изменить макет" : "Добавить раздел"}
          description="Выберите назначение и макет."
          confirmLabel={changingLayout ? "Применить" : "Вставить раздел"}
          cancelLabel="Отмена"
          intent="primary"
          onCancel={() => setLibrary(null)}
          onConfirm={insert}
        >
          {library && (
            <div
              className={`composer-library ${changingLayout ? "is-changing" : ""}`}
            >
              {!changingLayout && (
                <nav
                  className="composer-library-groups"
                  aria-label="Назначение раздела"
                >
                  {sectionTypes
                    .filter(
                      (t) => t !== "events" && t !== "adPlacement" && sectionAllowed(draft.pageKey, t),
                    )
                    .map((t) => (
                      <Button
                        key={t}
                        variant="ghost"
                        aria-pressed={library.type === t}
                        disabled={
                          !SECTION_REGISTRY[t].available(inventory) ||
                          (!SECTION_REGISTRY[t].repeatable &&
                            draft.sections.some((s) => s.type === t))
                        }
                        onClick={() =>
                          setLibrary({
                            ...library,
                            type: t,
                            variant: SECTION_REGISTRY[t].variants[0],
                          })
                        }
                      >
                        {SECTION_REGISTRY[t].label}
                      </Button>
                    ))}
                </nav>
              )}
              <LayoutChoices
                homepage={draft.pageKey === "home"}
                section={{
                  ...createSection(library.type, library.index),
                  variant: library.variant,
                }}
                onChange={(variant) => setLibrary({ ...library, variant })}
              />
              <p>
                Положение {library.index + 1} из {draft.sections.length + 1}
              </p>
            </div>
          )}
        </ConfirmDialog>
        <ConfirmDialog
          open={Boolean(confirm)}
          title={
            confirm?.kind === "leave"
              ? "Отменить изменения?"
              : confirm?.kind === "reset"
                ? `Применить «${confirm.label}»?`
                : confirm?.kind === "rollback"
                  ? "Восстановить публикацию?"
                  : "Опубликовать макет?"
          }
          description={
            confirm?.kind === "leave"
              ? "Несохранённые изменения будут отменены."
              : confirm?.kind === "reset"
                ? "Текущий макет будет заменён. Изменение можно отменить до сохранения."
                : confirm?.kind === "rollback"
                  ? "Сохранённый черновик и публикация будут заменены."
                  : `Сохранённый макет появится на странице «${page.label}».`
          }
          confirmLabel={
            confirm?.kind === "leave"
              ? "Отменить и выйти"
              : confirm?.kind === "reset"
                ? "Применить макет"
                : confirm?.kind === "rollback"
                  ? "Восстановить и опубликовать"
                  : "Опубликовать"
          }
          cancelLabel="Продолжить редактирование"
          loadingLabel="Сохранение"
          intent="primary"
          isPending={busy}
          error={error}
          onCancel={() => {
            if (!busy) setConfirm(null);
          }}
          onConfirm={() => {
            if (confirm?.kind === "leave") {
              leaving.current = true;
              router.push(confirm.href);
            } else if (confirm?.kind === "reset") {
              setDraft(structuredClone(confirm.layout));
              setSelected(confirm.layout.sections[0].id);
              setMode("working");
              setConfirm(null);
            } else if (confirm)
              void mutate(
                confirm.kind,
                confirm.kind === "rollback" ? confirm.revisionId : undefined,
              );
          }}
        >
          {confirm &&
            (confirm.kind === "publish" || confirm.kind === "rollback") && (
              <TextField
                label="Описание изменения"
                value={summary}
                maxLength={240}
                onChange={setSummary}
              />
            )}
        </ConfirmDialog>
        <dialog
          ref={fullscreen}
          className="composer-fullscreen"
          aria-label="Предпросмотр макета на весь экран"
          onCancel={() => setFull(false)}
        >
          <div className="composer-panel-heading">
            <h2>
              {page.label} · {mode}
            </h2>
            <Button variant="secondary" onClick={() => setFull(false)}>
              Закрыть предпросмотр
            </Button>
          </div>
          {full && preview}
        </dialog>
      </div>
    </AdminLayout>
  );
}
