"use client";
import { useState } from "react";
import { Button, Select } from "@/shared/components/ui";
import { LayoutChoices, SurfaceChoices, TextField } from "./LayoutChoices";
import {
  SECTION_REGISTRY,
  approvedCtaPaths,
  sectionName,
  type SectionConfig,
  type LayoutInventory,
} from "../lib/registry";
export function SectionInspector({
  section: s,
  inventory,
  patch,
  duplicate,
  remove,
  canRemove,
  canDuplicate,
}: {
  section: SectionConfig;
  inventory: LayoutInventory;
  patch: (patch: Partial<SectionConfig>) => void;
  duplicate: () => void;
  remove: () => void;
  canRemove: boolean;
  canDuplicate: boolean;
}) {
  const [query, setQuery] = useState("");
  const definition = SECTION_REGISTRY[s.type];
  const copy = (key: keyof SectionConfig["copy"], value: string) =>
    patch({ copy: { ...s.copy, [key]: value || undefined } });
  const source = (value: Partial<SectionConfig["contentSource"]>) =>
    patch({ contentSource: { ...s.contentSource, ...value } });
  const topics = [
    ...new Set(inventory.articles.flatMap((a) => [a.category, ...a.tags])),
  ].sort();
  return (
    <>
      <div className="composer-panel-heading">
        <h2>{sectionName(s)}</h2>
      </div>
      <div className="composer-inspector-fields">
        <div className="composer-section-meta">
          <span>{definition.label}</span>
          <label>
            <input
              type="checkbox"
              checked={s.enabled}
              disabled={s.type === "pageContent"}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />{" "}
            Visible
          </label>
        </div>
        <details open>
          <summary>Content</summary>
          <TextField
            label="Section name"
            value={sectionName(s)}
            onChange={(name) => patch({ name })}
            maxLength={80}
          />
          {definition.fields.includes("copy") && (
            <>
              <TextField
                label="Section heading"
                value={s.copy.title || ""}
                onChange={(v) => copy("title", v)}
              />
              <TextField
                label="Editorial label"
                value={s.copy.eyebrow || ""}
                maxLength={70}
                onChange={(v) => copy("eyebrow", v)}
              />
              <label className="editor-field">
                Description
                <textarea
                  rows={3}
                  maxLength={600}
                  value={s.copy.description || ""}
                  onChange={(e) => copy("description", e.target.value)}
                />
              </label>
            </>
          )}
          {s.type === "pageContent" && (
            <p>
              The existing page supplies its content, forms and metadata. This
              section stays visible.
            </p>
          )}
        </details>
        <details open>
          <summary>Layout</summary>
          <LayoutChoices
            section={s}
            onChange={(variant) => patch({ variant })}
          />
        </details>
        {s.type !== "pageContent" && (
          <details open>
            <summary>Appearance</summary>
            <SurfaceChoices
              section={s}
              onChange={(surface) => patch({ appearance: { surface } })}
            />
          </details>
        )}
        {(definition.fields.includes("articles") ||
          definition.fields.includes("issue")) && (
          <details open>
            <summary>Content source</summary>
            {definition.fields.includes("articles") && (
              <>
                <Select
                  label="Story selection"
                  value={s.contentSource.mode}
                  onChange={(mode) =>
                    source({
                      mode: mode as SectionConfig["contentSource"]["mode"],
                      ...(mode === "latestByTopic" && !s.contentSource.topic
                        ? { topic: topics[0] || "" }
                        : {}),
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
                {s.contentSource.mode === "latestByTopic" && (
                  <Select
                    label="Category or tag"
                    value={s.contentSource.topic}
                    onChange={(topic) => source({ topic })}
                    options={topics.map((value) => ({ value, label: value }))}
                  />
                )}
                {s.contentSource.mode === "selected" && (
                  <div className="composer-article-options">
                    <TextField
                      label="Find a published story"
                      value={query}
                      onChange={setQuery}
                      maxLength={100}
                    />
                    <p>
                      Selected order is preserved. Unavailable stories use
                      published fallbacks.
                    </p>
                    {inventory.articles
                      .filter((a) =>
                        `${a.title} ${a.author}`
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                      )
                      .map((a) => (
                        <label key={a.id}>
                          <input
                            type="checkbox"
                            checked={s.contentSource.ids.includes(a.id)}
                            disabled={
                              !s.contentSource.ids.includes(a.id) &&
                              s.contentSource.ids.length >= 12
                            }
                            onChange={(e) =>
                              source({
                                ids: e.target.checked
                                  ? [...s.contentSource.ids, a.id]
                                  : s.contentSource.ids.filter(
                                      (id) => id !== a.id,
                                    ),
                              })
                            }
                          />
                          <span>{a.title}</span>
                        </label>
                      ))}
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
                  value={s.contentSource.limit}
                  onChange={(e) => source({ limit: Number(e.target.value) })}
                />
              </label>
            )}
            {definition.fields.includes("issue") && (
              <Select
                label="Edition"
                value={s.contentSource.issueId || "latest"}
                onChange={(id) =>
                  source({ issueId: id === "latest" ? undefined : id })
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
          </details>
        )}
        {definition.fields.includes("copy") && (
          <details>
            <summary>Actions</summary>
            <TextField
              label="Optional action label"
              maxLength={60}
              value={s.copy.ctaLabel || ""}
              onChange={(v) => copy("ctaLabel", v)}
            />
            <Select
              label="Action destination"
              value={s.copy.ctaHref || "default"}
              onChange={(v) => copy("ctaHref", v === "default" ? "" : v)}
              options={[
                { value: "default", label: "Default destination" },
                ...approvedCtaPaths.map((value) => ({ value, label: value })),
              ]}
            />
          </details>
        )}
        <details>
          <summary>Advanced settings</summary>
          <p>
            Section ID: <code>{s.id}</code>
          </p>
          <p>{definition.description}</p>
          <div className="composer-actions">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canDuplicate}
              onClick={duplicate}
            >
              Duplicate
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!canRemove}
              onClick={remove}
            >
              Remove section
            </Button>
          </div>
          {!canRemove && (
            <p>This section is retained to protect the page’s content.</p>
          )}
        </details>
      </div>
    </>
  );
}
