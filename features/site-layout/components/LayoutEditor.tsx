"use client";
import Link from "next/link";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  FormField,
  Pill,
  Select,
  TextLink,
} from "@/shared/components/ui";
import { approvedNavigationKeys } from "@/shared/config/navigation";
import {
  SECTION_REGISTRY,
  approvedCtaPaths,
  createSection,
  sectionTypes,
  type LayoutInventory,
  type SectionConfig,
  type SectionType,
} from "../lib/registry";
import { resolveLayout } from "../lib/resolve";
import { mutateLayoutAction } from "../server/actions";
import type { LayoutState } from "../server/store";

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
  | { kind: "leave"; href: string };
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
  const [state, setState] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [selected, setSelected] = useState(initial.draft.sections[0]?.id);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [library, setLibrary] = useState(false);
  const [summary, setSummary] = useState("");
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const [removed, setRemoved] = useState<SectionConfig | null>(null);
  const [workspaceView, setWorkspaceView] = useState<"configure" | "preview">(
    "configure",
  );
  const [previewWidth, setPreviewWidth] = useState(1440);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewHealth, setPreviewHealth] = useState(0);
  const [articleQuery, setArticleQuery] = useState("");
  const [history, setHistory] = useState(revisions);
  const [conflicted, setConflicted] = useState(false);
  const leaving = useRef(false);
  const dragId = useRef<string | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.draft);
  const unpublished =
    JSON.stringify(state.draft) !== JSON.stringify(state.published);
  const resolved = useMemo(
    () => resolveLayout(draft, inventory),
    [draft, inventory],
  );
  const selectedSection = draft.sections.find((s) => s.id === selected);
  const definition = selectedSection
    ? SECTION_REGISTRY[selectedSection.type]
    : null;
  const warnings = resolved
    .filter((s) => s.config.enabled)
    .flatMap((s) => s.warnings);
  const topics = [
    ...new Set(inventory.articles.flatMap((a) => [a.category, ...a.tags])),
  ].sort();
  const locked = busy || !schemaReady;
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
      e.returnValue = "";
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
        a.hash ||
        !a.href.startsWith(window.location.origin)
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
    const health = (e: MessageEvent) => {
      if (
        e.origin === window.location.origin &&
        e.source === iframe.current?.contentWindow &&
        e.data?.type === "layout-preview-health" &&
        Number.isInteger(e.data.brokenImages)
      )
        setPreviewHealth(e.data.brokenImages);
    };
    window.addEventListener("message", health);
    return () => window.removeEventListener("message", health);
  }, []);
  function changeSection(patch: Partial<SectionConfig>) {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === selected ? { ...s, ...patch } : s,
      ),
    }));
    setError("");
  }
  function reorder(id: string, index: number) {
    setDraft((d) => {
      const sections = [...d.sections].sort((a, b) => a.order - b.order);
      const from = sections.findIndex((s) => s.id === id);
      if (from < 0 || index < 0 || index >= sections.length) return d;
      const [moved] = sections.splice(from, 1);
      sections.splice(index, 0, moved);
      return { ...d, sections: sections.map((s, order) => ({ ...s, order })) };
    });
  }
  function add(type: SectionType) {
    const s = createSection(type, draft.sections.length, crypto.randomUUID());
    setDraft((d) => ({ ...d, sections: [...d.sections, s] }));
    setSelected(s.id);
    setLibrary(false);
  }
  async function mutate(
    kind: "save" | "publish" | "rollback",
    revisionId?: string,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const input =
        kind === "save"
          ? { kind, expectedVersion: state.version, config: draft }
          : kind === "publish"
            ? { kind, expectedVersion: state.version, summary }
            : {
                kind,
                expectedVersion: state.version,
                summary: summary || "Restore previous published revision",
                revisionId,
              };
      const result = await mutateLayoutAction(input);
      if (!result.ok) {
        setError(result.message);
        setConflicted(result.code === "conflict");
        return;
      }
      setState(result.state);
      setDraft(result.state.draft);
      setMessage(result.message);
      setConflicted(false);
      setConfirm(null);
      setPreviewKey((k) => k + 1);
      if (kind !== "save") {
        if (result.revisions) setHistory(result.revisions);
        else
          setHistory((h) =>
            [
              {
                id: `session-${result.state.version}`,
                version: result.state.version,
                actor: "Administrator",
                summary: result.state.summary || "Published layout",
                createdAt: result.state.publishedAt || new Date(),
              },
              ...h,
            ].slice(0, 20),
          );
        setSummary("");
      }
    } catch {
      setError(
        "The request did not complete. Your input is preserved. Check your connection, reload to confirm the saved version, and retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  const patchCopy = (key: keyof SectionConfig["copy"], value: string) =>
    selectedSection &&
    changeSection({
      copy: { ...selectedSection.copy, [key]: value || undefined },
    });
  return (
    <div className="layout-editor">
      {!schemaReady && (
        <div className="editor-alert" role="alert">
          Site Layout storage is not installed. Apply migration
          0008_site_layout_editor before saving or publishing. The public site
          is using safe defaults.
        </div>
      )}
      <div className="layout-toolbar">
        <div>
          <strong>Homepage</strong>
          <Pill tone={dirty || unpublished ? "warning" : "success"}>
            {dirty
              ? "Unsaved changes"
              : unpublished
                ? "Unpublished changes"
                : state.publishedAt
                  ? "Published"
                  : "Default layout"}{" "}
          </Pill>
          <span className="layout-version">Version {state.version}</span>
        </div>
        <div>
          <Button
            disabled={locked || !dirty || conflicted}
            isLoading={busy}
            loadingLabel="Working"
            onClick={() => void mutate("save")}
          >
            Save draft
          </Button>
          <Button
            variant="secondary"
            disabled={locked || dirty || conflicted}
            onClick={() => {
              setError("");
              setConfirm({ kind: "publish" });
            }}
          >
            Publish saved draft
          </Button>
        </div>
      </div>
      <p className="publication-status">
        {state.publishedAt
          ? `Last published ${new Date(state.publishedAt).toLocaleString("en-US")} by ${state.publishedBy}. ${state.summary || ""}`
          : "Default composition is live."}
      </p>
      <div className="editor-feedback" aria-live="polite">
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
        {conflicted && (
          <>
            <a href="/admin/site-layout" className="underline">
              Reload latest version
            </a>
            <p>Copy any local changes you want to keep before reloading.</p>
          </>
        )}
      </div>
      <div
        className="layout-view-switch"
        role="group"
        aria-label="Layout workspace view"
      >
        {(["configure", "preview"] as const).map((view) => (
          <Button
            key={view}
            variant="secondary"
            aria-pressed={workspaceView === view}
            onClick={() => setWorkspaceView(view)}
          >
            {view === "configure" ? "Configure" : "Preview"}
          </Button>
        ))}
      </div>
      <div className="layout-workbench" data-view={workspaceView}>
        <fieldset disabled={locked} className="layout-panels">
          <legend className="sr-only">Homepage sections and properties</legend>
          <div className="section-list-panel">
            <div className="panel-heading">
              <h2>Sections</h2>
              <Button
                size="sm"
                variant="text"
                disabled={draft.sections.length >= 40}
                onClick={() => setLibrary(!library)}
                aria-expanded={library}
              >
                <Plus size={16} />
                Add section
              </Button>
            </div>
            {library && (
              <div className="section-library">
                <h3>Section library</h3>
                {sectionTypes.map((type) => {
                  const d = SECTION_REGISTRY[type];
                  const available = d.available(inventory);
                  const exists =
                    !d.repeatable &&
                    draft.sections.some((s) => s.type === type);
                  return (
                    <div key={type}>
                      <div>
                        <strong>{d.label}</strong>
                        <p>
                          {d.prerequisite}
                          {exists ? " · Already added" : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!available || exists}
                        onClick={() => add(type)}
                      >
                        Add
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            <ol className="section-list">
              {resolved.map((s, index) => (
                <li
                  key={s.config.id}
                  className={selected === s.config.id ? "selected" : ""}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragId.current) reorder(dragId.current, index);
                    dragId.current = null;
                  }}
                >
                  <div className="section-row">
                    <button
                      className="drag-handle"
                      type="button"
                      draggable
                      aria-label={`Drag ${SECTION_REGISTRY[s.config.type].label}; or use Move up and Move down`}
                      title="Drag to reorder; Move buttons are also available"
                      onDragStart={() => {
                        dragId.current = s.config.id;
                      }}
                    >
                      <GripVertical size={18} />
                    </button>
                    <button
                      type="button"
                      className="section-select"
                      aria-pressed={selected === s.config.id}
                      onClick={() => setSelected(s.config.id)}
                    >
                      <SectionThumbnail
                        type={s.config.type}
                        surface={s.config.appearance.surface}
                      />
                      <strong>
                        {s.config.copy.title ||
                          SECTION_REGISTRY[s.config.type].label}
                      </strong>
                      <span>
                        {!s.config.enabled
                          ? "Hidden"
                          : !s.available
                            ? "Unavailable"
                            : JSON.stringify(s.config) ===
                                JSON.stringify(
                                  state.published.sections.find(
                                    (p) => p.id === s.config.id,
                                  ),
                                )
                              ? state.publishedAt
                                ? "Published"
                                : "Default layout"
                              : "Draft"}
                      </span>
                    </button>
                  </div>
                  <div className="section-controls">
                    <label>
                      <input
                        type="checkbox"
                        checked={s.config.enabled}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            sections: d.sections.map((c) =>
                              c.id === s.config.id
                                ? { ...c, enabled: e.target.checked }
                                : c,
                            ),
                          }))
                        }
                      />
                      Visible
                    </label>
                    <Button
                      size="icon"
                      variant="text"
                      aria-label={`Move ${SECTION_REGISTRY[s.config.type].label} up`}
                      disabled={index === 0}
                      onClick={() => reorder(s.config.id, index - 1)}
                    >
                      <ArrowUp size={16} />
                    </Button>
                    <Button
                      size="icon"
                      variant="text"
                      aria-label={`Move ${SECTION_REGISTRY[s.config.type].label} down`}
                      disabled={index === resolved.length - 1}
                      onClick={() => reorder(s.config.id, index + 1)}
                    >
                      <ArrowDown size={16} />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
            {removed && (
              <div className="editor-feedback">
                Section removed.{" "}
                <Button
                  variant="text"
                  disabled={
                    !SECTION_REGISTRY[removed.type].repeatable &&
                    draft.sections.some((s) => s.type === removed.type)
                  }
                  onClick={() => {
                    setDraft((d) => ({
                      ...d,
                      sections: [
                        ...d.sections,
                        { ...removed, order: d.sections.length },
                      ],
                    }));
                    setSelected(removed.id);
                    setRemoved(null);
                  }}
                >
                  Undo
                </Button>
              </div>
            )}
          </div>
          <div className="property-inspector">
            {selectedSection && definition ? (
              <>
                <div className="panel-heading">
                  <h2>{definition.label}</h2>
                </div>
                <details className="inspector-description">
                  <summary>About this section</summary>
                  <p>{definition.description}</p>
                </details>
                <div className="inspector-fields">
                  <Field
                    label="Section heading"
                    value={selectedSection.copy.title || ""}
                    onChange={(v) => patchCopy("title", v)}
                    maxLength={180}
                  />
                  <Field
                    label="Editorial label"
                    value={selectedSection.copy.eyebrow || ""}
                    onChange={(v) => patchCopy("eyebrow", v)}
                    maxLength={70}
                  />
                  <label className="editor-field">
                    Description
                    <textarea
                      rows={4}
                      maxLength={600}
                      value={selectedSection.copy.description || ""}
                      onChange={(e) => patchCopy("description", e.target.value)}
                    />
                  </label>
                  <div className="inspector-pair">
                    <Select
                      label="Layout variant"
                      value={selectedSection.variant}
                      onChange={(v) => changeSection({ variant: v })}
                      options={definition.variants.map((value) => ({
                        value,
                        label: value.charAt(0).toUpperCase() + value.slice(1),
                      }))}
                    />
                    <Select
                      label="Background"
                      value={selectedSection.appearance.surface}
                      onChange={(v) =>
                        changeSection({
                          appearance: {
                            surface:
                              v as SectionConfig["appearance"]["surface"],
                          },
                        })
                      }
                      options={[
                        "pearl",
                        "blush",
                        "plum",
                        ...(selectedSection.type === "hero"
                          ? ["nudeGradient"]
                          : []),
                      ].map((value) => ({
                        value,
                        label:
                          value === "nudeGradient"
                            ? "Nude gradient"
                            : value.charAt(0).toUpperCase() + value.slice(1),
                      }))}
                    />
                  </div>
                  <Field
                    label="Optional action label"
                    value={selectedSection.copy.ctaLabel || ""}
                    onChange={(v) => patchCopy("ctaLabel", v)}
                    maxLength={60}
                  />
                  <Select
                    label="Action destination"
                    value={selectedSection.copy.ctaHref || "default"}
                    onChange={(v) =>
                      patchCopy("ctaHref", v === "default" ? "" : v)
                    }
                    options={[
                      { value: "default", label: "Default destination" },
                      ...approvedCtaPaths.map((value) => ({
                        value,
                        label: value,
                      })),
                    ]}
                  />
                  {definition.fields.includes("articles") && (
                    <>
                      <Select
                        label="Story selection"
                        value={selectedSection.contentSource.mode}
                        onChange={(v) =>
                          changeSection({
                            contentSource: {
                              ...selectedSection.contentSource,
                              mode: v as
                                "selected" | "latest" | "latestByTopic",
                            },
                          })
                        }
                        options={[
                          { value: "latest", label: "Latest eligible stories" },
                          {
                            value: "selected",
                            label: "Selected stories with fallback",
                          },
                          {
                            value: "latestByTopic",
                            label: "Latest by category or tag",
                          },
                        ]}
                      />
                      {selectedSection.contentSource.mode ===
                        "latestByTopic" && (
                        <Select
                          label="Category or tag"
                          value={selectedSection.contentSource.topic}
                          onChange={(topic) =>
                            changeSection({
                              contentSource: {
                                ...selectedSection.contentSource,
                                topic,
                              },
                            })
                          }
                          options={topics.map((value) => ({
                            value,
                            label: value,
                          }))}
                        />
                      )}
                      {selectedSection.contentSource.mode === "selected" && (
                        <div className="article-selection">
                          <Field
                            label="Find a published story"
                            value={articleQuery}
                            onChange={setArticleQuery}
                            maxLength={100}
                          />
                          <p>
                            Selections keep click order. Missing or unpublished
                            stories use eligible published fallbacks.
                          </p>
                          <div>
                            {inventory.articles
                              .filter((a) =>
                                `${a.title} ${a.author}`
                                  .toLowerCase()
                                  .includes(articleQuery.toLowerCase()),
                              )
                              .map((a) => (
                                <label key={a.id}>
                                  <input
                                    type="checkbox"
                                    checked={selectedSection.contentSource.ids.includes(
                                      a.id,
                                    )}
                                    onChange={(e) =>
                                      changeSection({
                                        contentSource: {
                                          ...selectedSection.contentSource,
                                          ids: e.target.checked
                                            ? [
                                                ...selectedSection.contentSource
                                                  .ids,
                                                a.id,
                                              ].slice(0, 12)
                                            : selectedSection.contentSource.ids.filter(
                                                (id) => id !== a.id,
                                              ),
                                        },
                                      })
                                    }
                                  />
                                  <span>{a.title}</span>
                                </label>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {definition.fields.includes("limit") && (
                    <label className="editor-field">
                      Number of stories
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={selectedSection.contentSource.limit}
                        onChange={(e) =>
                          changeSection({
                            contentSource: {
                              ...selectedSection.contentSource,
                              limit: Number(e.target.value),
                            },
                          })
                        }
                      />
                    </label>
                  )}
                  {definition.fields.includes("issue") && (
                    <Select
                      label="Edition"
                      value={selectedSection.contentSource.issueId || "latest"}
                      onChange={(id) =>
                        changeSection({
                          contentSource: {
                            ...selectedSection.contentSource,
                            issueId: id === "latest" ? undefined : id,
                          },
                        })
                      }
                      options={[
                        { value: "latest", label: "Latest available edition" },
                        ...inventory.issues.map((i) => ({
                          value: i.id,
                          label: `${i.issueYear} / ${i.issueMonth} — ${i.fileName}`,
                        })),
                      ]}
                    />
                  )}
                  <div className="section-actions">
                    {definition.repeatable && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={draft.sections.length >= 40}
                        onClick={() => {
                          const section = {
                            ...selectedSection,
                            id: crypto.randomUUID(),
                            order: draft.sections.length,
                          };
                          setDraft((d) => ({
                            ...d,
                            sections: [...d.sections, section],
                          }));
                          setSelected(section.id);
                        }}
                      >
                        Duplicate
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={
                        draft.sections.length <= 1 ||
                        ["hero", "coverInterview"].includes(
                          selectedSection.type,
                        )
                      }
                      onClick={() => {
                        setRemoved(selectedSection);
                        const sections = draft.sections
                          .filter((s) => s.id !== selected)
                          .map((s, order) => ({ ...s, order }));
                        setDraft((d) => ({ ...d, sections }));
                        setSelected(sections[0]?.id);
                      }}
                    >
                      Remove section
                    </Button>
                    {["hero", "coverInterview"].includes(
                      selectedSection.type,
                    ) && (
                      <p>
                        Use Visible to hide this section and keep its settings.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p>Select a section to edit its properties.</p>
            )}
          </div>
        </fieldset>
        <details className="editor-navigation-settings">
          <summary>Public navigation visibility</summary>
          <p>Only existing, available destinations appear publicly.</p>
          {approvedNavigationKeys.map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                disabled={locked}
                checked={!draft.hiddenNavigation.includes(key)}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hiddenNavigation: e.target.checked
                      ? d.hiddenNavigation.filter((k) => k !== key)
                      : [...d.hiddenNavigation, key],
                  }))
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
        </details>
        {warnings.length > 0 && (
          <div className="editor-warnings">
            <h2>Content checks</h2>
            <ul>
              {[...new Set(warnings)].map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        <section className="layout-preview">
          <div className="panel-heading">
            <div>
              <h2>Saved draft preview</h2>
              <p>
                {dirty
                  ? "Save your changes to update this preview."
                  : "This preview uses the saved draft."}
              </p>
            </div>
            <div className="preview-controls">
              {[
                [1440, "Desktop"],
                [768, "Tablet"],
                [375, "Mobile"],
              ].map(([width, label]) => (
                <Button
                  key={width}
                  size="sm"
                  variant="text"
                  aria-pressed={previewWidth === width}
                  onClick={() => setPreviewWidth(Number(width))}
                >
                  {label}
                </Button>
              ))}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPreviewKey((k) => k + 1)}
              >
                Refresh
              </Button>
              <TextLink
                href="/admin/site-layout/preview"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open preview ↗
              </TextLink>
            </div>
          </div>
          {previewHealth > 0 && (
            <p className="editor-alert" role="status">
              Preview detected {previewHealth} unavailable image(s). Check the
              article’s media before publishing.
            </p>
          )}
          <ResponsivePreview width={previewWidth}>
            <iframe
              ref={iframe}
              title="Saved homepage draft"
              src={`/admin/site-layout/preview?v=${state.version}&refresh=${previewKey}`}
              style={{ width: previewWidth, height: 900 }}
            />
          </ResponsivePreview>
        </section>
      </div>
      <details
        className="layout-history workspace-disclosure"
        open={historyOffset > 0}
      >
        <summary>
          Revision history{" "}
          <Pill dot={false}>
            {history.length}
            {history.length === 20 ? "+" : ""}
          </Pill>
        </summary>
        <p>
          Publishing and rollback create a revision. Draft saves do not change
          the public site.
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
                    {new Date(r.createdAt).toLocaleString("en-US")} · {r.actor}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={locked || dirty || r.id.startsWith("session-")}
                  onClick={() => {
                    setError("");
                    setConfirm({ kind: "rollback", revisionId: r.id });
                  }}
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
              href={`/admin/site-layout?history=${Math.max(0, historyOffset - 20)}`}
            >
              Newer revisions
            </Link>
          )}
          {history.length === 20 && (
            <Link href={`/admin/site-layout?history=${historyOffset + 20}`}>
              Older revisions
            </Link>
          )}
          <Link href="/admin/site-layout">Reload history</Link>
        </nav>
      </details>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={
          confirm?.kind === "leave"
            ? "Discard unsaved changes?"
            : confirm?.kind === "rollback"
              ? "Restore this revision?"
              : "Publish the saved draft?"
        }
        description={
          confirm?.kind === "leave"
            ? "Your unsaved layout changes will be discarded. The saved draft stays available."
            : confirm?.kind === "rollback"
              ? "This replaces the saved draft and published layout. The current publication remains in revision history."
              : "The saved layout will become visible on the public homepage. It can be restored from revision history."
        }
        confirmLabel={
          confirm?.kind === "leave"
            ? "Discard and leave"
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
            window.location.assign(confirm.href);
          } else if (confirm)
            void mutate(
              confirm.kind,
              confirm.kind === "rollback" ? confirm.revisionId : undefined,
            );
        }}
      >
        {confirm?.kind !== "leave" && (
          <label className="editor-field publication-summary">
            Change summary
            <input
              value={summary}
              minLength={3}
              maxLength={240}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe what readers will see"
            />
          </label>
        )}
      </ConfirmDialog>
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
}) {
  const id = useId();
  return (
    <FormField id={id} label={label}>
      <input
        className="input-control"
        id={id}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </FormField>
  );
}

/** Structural cue only; the adjacent saved-page preview remains authoritative. */
function SectionThumbnail({
  type,
  surface,
}: {
  type: SectionType;
  surface: string;
}) {
  const split = [
    "hero",
    "coverInterview",
    "aboutMagazine",
    "featureIssue",
  ].includes(type);
  const grid = ["latestStories", "interviews", "partners"].includes(type);
  return (
    <svg
      className="layout-section-thumbnail"
      data-surface={surface}
      viewBox="0 0 100 54"
      aria-hidden="true"
    >
      {split ? (
        <>
          <rect
            x="7"
            y="7"
            width="38"
            height="40"
            className="thumbnail-image"
          />
          <path d="M54 15h37M54 21h30M54 31h34M54 36h27" />
          <rect x="54" y="42" width="17" height="3" />
        </>
      ) : grid ? (
        <>
          <path d="M7 8h40" />
          {[7, 37, 67].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="16"
                width="25"
                height="23"
                className="thumbnail-image"
              />
              <path d={`M${x} 44h23M${x} 48h17`} />
            </g>
          ))}
        </>
      ) : (
        <>
          <path d="M24 14h52M15 24h70M24 30h52" />
          <rect x="36" y="39" width="28" height="6" />
        </>
      )}
    </svg>
  );
}
