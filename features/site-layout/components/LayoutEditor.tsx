"use client";
import Link from "next/link";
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
  ArrowDown,
  ArrowUp,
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
  X,
} from "lucide-react";
import {
  Button,
  ConfirmDialog,
  Pill,
  Select,
  TextLink,
} from "@/shared/components/ui";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { approvedNavigationKeys } from "@/shared/config/navigation";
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
import { workingReducer, layoutFingerprint } from "../lib/working-history";
import { mutateLayoutAction } from "../server/actions";
import type { LayoutState } from "../server/store";
import {
  LayoutChoices,
  LayoutThumbnail,
  SurfaceChoices,
  TextField,
} from "./LayoutChoices";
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
  revisions,
  historyOffset,
}: {
  state: LayoutState;
  inventory: LayoutInventory;
  schemaReady: boolean;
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
  const [quick, setQuick] = useState(false);
  const [message, setMessage] = useState("");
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
  const [history, setHistory] = useState(revisions);
  const [pageSearch, setPageSearch] = useState("");
  const [sectionSearch, setSectionSearch] = useState("");
  const [mobilePanel, setMobilePanel] = useState("structure");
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
  const current =
    mode === "working"
      ? draft
      : mode === "saved"
        ? state.draft
        : mode === "published"
          ? state.published
          : baseline;
  const sendPreview = useCallback(
    (scrollTo?: string) =>
      iframe.current?.contentWindow?.postMessage(
        {
          type: "journal-layout-update",
          layout: current,
          selected,
          editing: mode === "working",
          scrollTo,
        },
        location.origin,
      ),
    [current, selected, mode],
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
        setQuick(true);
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
    setQuick(false);
    sendPreview(id);
  }
  function reorder(id: string, index: number) {
    setDraft((d) => {
      const sections = d.sections.toSorted((a, b) => a.order - b.order);
      const from = sections.findIndex((s) => s.id === id);
      if (from < 0 || index < 0 || index >= sections.length) return d;
      const [moved] = sections.splice(from, 1);
      sections.splice(index, 0, moved);
      return { ...d, sections: sections.map((s, order) => ({ ...s, order })) };
    });
    setMode("working");
  }
  function openLibrary(index: number) {
    const type = sectionTypes.find(
      (t) =>
        t !== "events" &&
        sectionAllowed(draft.pageKey, t) &&
        SECTION_REGISTRY[t].available(inventory) &&
        (SECTION_REGISTRY[t].repeatable ||
          !draft.sections.some((s) => s.type === t)),
    );
    if (type)
      setLibrary({ index, type, variant: SECTION_REGISTRY[type].variants[0] });
  }
  function insert() {
    if (!library) return;
    const section = {
      ...createSection(library.type, library.index, crypto.randomUUID()),
      variant: library.variant,
    };
    const sections = [...ordered];
    sections.splice(library.index, 0, section);
    setDraft({
      ...draft,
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
                  ? "Restore previous published revision"
                  : ""),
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
      if (result.revisions) setHistory(result.revisions);
    } catch {
      setError(
        "The request did not complete. Your changes are preserved. Check your connection and retry.",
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
      aria-label="Scrollable page preview"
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
    <div className="composer">
      {!schemaReady && (
        <p className="editor-alert" role="alert">
          Layout storage is not installed. Editing requires the reviewed Site
          Layout migration.
        </p>
      )}
      <div className="composer-toolbar">
        <div className="composer-page-picker">
          <TextField
            label="Find a page"
            value={pageSearch}
            maxLength={80}
            onChange={setPageSearch}
          />
          <Select
            label="Page or shared template"
            value={draft.pageKey}
            onChange={changePage}
            disabled={busy}
            options={PAGE_REGISTRY.filter(
              (p) =>
                p.key === draft.pageKey ||
                `${p.label} ${p.path} ${p.kind}`
                  .toLowerCase()
                  .includes(pageSearch.toLowerCase()),
            ).map((p) => ({
              value: p.key,
              label: p.label,
              description: `${p.kind} · ${p.path}`,
            }))}
          />
        </div>
        <div className="composer-save">
          <Pill tone={dirty || unpublished ? "warning" : "neutral"}>
            {dirty
              ? "Working draft · Unsaved"
              : unpublished
                ? "Saved draft"
                : state.publishedAt
                  ? "Published"
                  : "Default layout"}
          </Pill>
          <span>Version {state.version}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={locked || !dirty || conflicted}
            onClick={() => void mutate("save")}
          >
            Save draft
          </Button>
          <Button
            size="sm"
            disabled={locked || dirty || !unpublished || conflicted}
            onClick={() => setConfirm({ kind: "publish" })}
          >
            Publish saved draft
          </Button>
        </div>
      </div>
      <div className="composer-version-toolbar">
        <Select
          label="Use version as working draft"
          value="current"
          disabled={locked}
          onChange={selectVersion}
          options={[
            { value: "current", label: "Current working draft" },
            { value: "default", label: "Default layout" },
            { value: "saved", label: "Saved draft" },
            { value: "published", label: "Published layout" },
          ]}
        />
        <Button
          size="icon"
          variant="tertiary"
          aria-label="Undo layout change"
          disabled={locked || !working.past.length}
          onClick={() => dispatch({ type: "undo" })}
        >
          <Undo2 size={18} />
        </Button>
        <Button
          size="icon"
          variant="tertiary"
          aria-label="Redo layout change"
          disabled={locked || !working.future.length}
          onClick={() => dispatch({ type: "redo" })}
        >
          <Redo2 size={18} />
        </Button>
        <span>
          {page.kind} · {page.path}
        </span>
        <TextLink
          href={
            page.key === "article"
              ? inventory.articles[0]
                ? `/articles/${inventory.articles[0].slug}`
                : "/articles"
              : page.path
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          View public page
        </TextLink>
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
              Reload latest version
            </TextLink>
          )}
        </p>
      )}
      <div
        className="composer-mobile-tabs"
        role="group"
        aria-label="Workbench panels"
      >
        {["structure", "preview", "inspector"].map((value) => (
          <Button
            key={value}
            size="sm"
            variant="secondary"
            aria-pressed={mobilePanel === value}
            onClick={() => setMobilePanel(value)}
          >
            {value[0].toUpperCase() + value.slice(1)}
          </Button>
        ))}
      </div>
      <div className="composer-grid" data-panel={mobilePanel}>
        <section
          className="composer-panel composer-structure"
          aria-label="Page structure"
        >
          <div className="composer-panel-heading">
            <h2>Sections</h2>
            <Button
              size="icon"
              variant="tertiary"
              aria-label="Add section"
              disabled={locked || draft.sections.length >= 40}
              onClick={() => openLibrary(ordered.length)}
            >
              <Plus size={18} />
            </Button>
          </div>
          {ordered.length > 8 && (
            <div className="composer-search">
              <TextField
                label="Find a section"
                value={sectionSearch}
                onChange={setSectionSearch}
              />
            </div>
          )}
          <ol className="composer-section-list">
            {ordered.map((s, index) => (
              <li
                key={s.id}
                hidden={
                  !`${sectionName(s)} ${LAYOUT_VARIANTS[s.variant].label}`
                    .toLowerCase()
                    .includes(sectionSearch.toLowerCase())
                }
              >
                <Button
                  className="composer-insert"
                  size="sm"
                  variant="tertiary"
                  disabled={locked || draft.sections.length >= 40}
                  aria-label={`Insert section before ${sectionName(s)}`}
                  onClick={() => openLibrary(index)}
                >
                  <Plus size={12} />
                  <span>Add section here</span>
                </Button>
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
                    aria-label={`Drag ${sectionName(s)}; move buttons also available`}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", s.id)
                    }
                  >
                    <GripVertical size={14} />
                  </Button>
                  <Button
                    className="composer-select"
                    variant="tertiary"
                    aria-pressed={selectedSection.id === s.id}
                    onClick={() => choose(s.id)}
                  >
                    <LayoutThumbnail
                      variant={s.variant}
                      surface={s.appearance.surface}
                    />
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
                      aria-label={`${s.enabled ? "Hide" : "Show"} ${sectionName(s)}`}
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
                    <Button
                      size="icon"
                      variant="tertiary"
                      disabled={locked || index === 0}
                      aria-label={`Move ${sectionName(s)} up`}
                      onClick={() => reorder(s.id, index - 1)}
                    >
                      <ArrowUp size={14} />
                    </Button>
                    <Button
                      size="icon"
                      variant="tertiary"
                      disabled={locked || index === ordered.length - 1}
                      aria-label={`Move ${sectionName(s)} down`}
                      onClick={() => reorder(s.id, index + 1)}
                    >
                      <ArrowDown size={14} />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="composer-panel-footer">
            {draft.sections.filter((s) => s.enabled).length} visible ·{" "}
            {draft.sections.filter((s) => !s.enabled).length} hidden
            <Button
              size="sm"
              variant="tertiary"
              disabled={locked || draft.sections.length >= 40}
              onClick={() => openLibrary(ordered.length)}
            >
              <Plus size={14} />
              Add section
            </Button>
          </div>
        </section>
        <section
          className="composer-panel composer-preview"
          aria-label="Interactive website preview"
        >
          <div className="composer-preview-toolbar">
            <div role="group" aria-label="Preview version">
              {(
                [
                  ["working", "Editing"],
                  ["saved", "Saved"],
                  ["published", "Published"],
                  ["default", "Default"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  size="sm"
                  variant="tertiary"
                  aria-pressed={mode === value}
                  onClick={() => {
                    setMode(value);
                    setQuick(false);
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div role="group" aria-label="Preview viewport">
              {(
                [
                  [1440, "Desktop", Monitor],
                  [768, "Tablet", Tablet],
                  [375, "Mobile", Smartphone],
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
                aria-label="Refresh preview"
                onClick={() => setPreviewKey((v) => v + 1)}
              >
                <RefreshCw size={16} />
              </Button>
              <Button
                size="icon"
                variant="tertiary"
                aria-label="Full-screen preview"
                onClick={() => setFull(true)}
              >
                <Maximize size={16} />
              </Button>
            </div>
          </div>
          <div className="composer-browser-bar">
            <span>
              {page.path} · {mode === "working" ? "Working draft" : mode}
            </span>
            <span>{previewWidth} px</span>
          </div>
          {quick && mode === "working" && (
            <fieldset
              disabled={locked}
              className="composer-quick"
              aria-label="Quick edit"
              onKeyDown={(e) => {
                if (e.key === "Escape") setQuick(false);
              }}
            >
              <div className="composer-panel-heading">
                <strong>{sectionName(selectedSection)}</strong>
                <Button
                  size="icon"
                  variant="tertiary"
                  aria-label="Close quick edit"
                  onClick={() => setQuick(false)}
                >
                  <X size={16} />
                </Button>
              </div>
              {selectedSection.type !== "pageContent" && (
                <TextField
                  label="Quick heading"
                  value={selectedSection.copy.title || ""}
                  onChange={(title) =>
                    patch({ copy: { ...selectedSection.copy, title } })
                  }
                />
              )}
              <Select
                label="Quick layout"
                value={selectedSection.variant}
                onChange={(variant) => patch({ variant })}
                options={SECTION_REGISTRY[selectedSection.type].variants.map(
                  (value) => ({ value, label: LAYOUT_VARIANTS[value].label }),
                )}
              />
              {selectedSection.type !== "pageContent" && (
                <>
                  <SurfaceChoices
                    section={selectedSection}
                    onChange={(surface) => patch({ appearance: { surface } })}
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedSection.enabled}
                      onChange={(e) => patch({ enabled: e.target.checked })}
                    />{" "}
                    Visible in page
                  </label>
                </>
              )}
              <Button
                size="sm"
                variant="tertiary"
                onClick={() => {
                  setMobilePanel("inspector");
                  setQuick(false);
                  document
                    .getElementById("composer-inspector")
                    ?.scrollIntoView({ block: "nearest" });
                }}
              >
                Full section settings
              </Button>
            </fieldset>
          )}
          {previewHealth > 0 && (
            <p className="editor-alert" role="status">
              Preview detected {previewHealth} unavailable images. Check the
              source media before publishing.
            </p>
          )}
          {!full && preview}
          {mode !== "working" && (
            <div className="composer-panel-footer">
              Read-only preview
              <Button
                size="sm"
                variant="secondary"
                onClick={() => selectVersion(mode)}
              >
                Use as working draft
              </Button>
            </div>
          )}
        </section>
        <fieldset
          disabled={locked}
          id="composer-inspector"
          className="composer-panel composer-inspector"
          aria-label="Section inspector"
        >
          <SectionInspector
            key={selectedSection.id}
            section={selectedSection}
            inventory={inventory}
            patch={patch}
            canDuplicate={
              SECTION_REGISTRY[selectedSection.type].repeatable &&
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
            remove={() => {
              const sections = ordered
                .filter((s) => s.id !== selectedSection.id)
                .map((s, order) => ({ ...s, order }));
              setDraft({ ...draft, sections });
              setSelected(sections[0].id);
              setMessage(
                "Section removed. Undo restores it at its original position.",
              );
            }}
          />
        </fieldset>
      </div>
      <div className="composer-utilities">
        <details className="workspace-disclosure">
          <summary>Content checks</summary>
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
            <p>All enabled sections have eligible content.</p>
          )}
        </details>
        <details className="workspace-disclosure">
          <summary>Public navigation</summary>
          {draft.pageKey === "home" ? (
            <>
              <p>
                Global navigation uses the homepage publication. Only available
                destinations appear.
              </p>
              {approvedNavigationKeys.map((key) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    disabled={locked}
                    checked={!draft.hiddenNavigation.includes(key)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hiddenNavigation: e.target.checked
                          ? draft.hiddenNavigation.filter((k) => k !== key)
                          : [...draft.hiddenNavigation, key],
                      })
                    }
                  />
                  {
                    {
                      magazine: "Magazine",
                      stories: "Stories",
                      about: "About",
                      print: "Printed copies",
                    }[key]
                  }
                </label>
              ))}
            </>
          ) : (
            <p>
              <TextLink href="/admin/site-layout">
                Edit global navigation on the homepage
              </TextLink>
            </p>
          )}
        </details>
        <details
          className="workspace-disclosure composer-history"
          open={historyOffset > 0}
        >
          <summary>Revision history · {history.length}</summary>
          <p>
            Restore replaces the saved draft and live composition, and records
            another revision.
          </p>
          {history.length ? (
            <ol>
              {history.map((r) => (
                <li key={r.id}>
                  <div>
                    <strong>
                      Version {r.version} · {r.summary}
                    </strong>
                    <p>
                      {new Date(r.createdAt).toLocaleString("en-US")} ·{" "}
                      {r.actor}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={locked || dirty || conflicted}
                    onClick={() =>
                      setConfirm({ kind: "rollback", revisionId: r.id })
                    }
                  >
                    Restore
                  </Button>
                </li>
              ))}
            </ol>
          ) : (
            <p>No publication revisions yet.</p>
          )}
          <nav aria-label="Revision pages">
            {historyOffset > 0 && (
              <Link
                href={`?page=${encodeURIComponent(draft.pageKey)}&history=${Math.max(0, historyOffset - 20)}`}
              >
                Newer revisions
              </Link>
            )}
            {history.length === 20 && (
              <Link
                href={`?page=${encodeURIComponent(draft.pageKey)}&history=${historyOffset + 20}`}
              >
                Older revisions
              </Link>
            )}
          </nav>
        </details>
      </div>
      <ConfirmDialog
        open={Boolean(library)}
        title="Add section"
        description="Choose a section type and a compatible layout."
        confirmLabel="Insert section"
        cancelLabel="Cancel"
        intent="primary"
        onCancel={() => setLibrary(null)}
        onConfirm={insert}
      >
        {library && (
          <div className="composer-library">
            <Select
              label="Section type"
              value={library.type}
              onChange={(value) =>
                setLibrary({
                  ...library,
                  type: value as SectionType,
                  variant: SECTION_REGISTRY[value as SectionType].variants[0],
                })
              }
              options={sectionTypes
                .filter(
                  (t) => t !== "events" && sectionAllowed(draft.pageKey, t),
                )
                .map((t) => ({
                  value: t,
                  label: SECTION_REGISTRY[t].label,
                  description: SECTION_REGISTRY[t].prerequisite,
                  disabled:
                    !SECTION_REGISTRY[t].available(inventory) ||
                    (!SECTION_REGISTRY[t].repeatable &&
                      draft.sections.some((s) => s.type === t)),
                }))}
            />
            <LayoutChoices
              section={{
                ...createSection(library.type, library.index),
                variant: library.variant,
              }}
              onChange={(variant) => setLibrary({ ...library, variant })}
            />
            <p>
              Position {library.index + 1} of {draft.sections.length + 1}
            </p>
          </div>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={
          confirm?.kind === "leave"
            ? "Discard unsaved changes?"
            : confirm?.kind === "reset"
              ? `Use the ${confirm.label}?`
              : confirm?.kind === "rollback"
                ? "Restore this revision?"
                : "Publish the saved draft?"
        }
        description={
          confirm?.kind === "leave"
            ? "Unsaved changes will be discarded. Your saved draft remains available."
            : confirm?.kind === "reset"
              ? "This replaces your local working draft. Save and publish separately when ready. Undo can restore your current work."
              : confirm?.kind === "rollback"
                ? "This replaces the saved draft and published layout. The previous publication remains in history."
                : `The saved composition will become visible on ${page.label}.`
        }
        confirmLabel={
          confirm?.kind === "leave"
            ? "Discard and leave"
            : confirm?.kind === "reset"
              ? "Use as working draft"
              : confirm?.kind === "rollback"
                ? "Restore and publish"
                : "Publish"
        }
        cancelLabel="Keep editing"
        loadingLabel="Saving"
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
              label="Change summary"
              value={summary}
              maxLength={240}
              onChange={setSummary}
            />
          )}
      </ConfirmDialog>
      <dialog
        ref={fullscreen}
        className="composer-fullscreen"
        aria-label="Full-screen layout preview"
        onCancel={() => setFull(false)}
      >
        <div className="composer-panel-heading">
          <h2>
            {page.label} · {mode}
          </h2>
          <Button variant="secondary" onClick={() => setFull(false)}>
            Close preview
          </Button>
        </div>
        {full && preview}
      </dialog>
    </div>
  );
}
