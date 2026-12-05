"use client";

import {
  FilePenLine,
  LayoutTemplate,
  Layers,
  Link2,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from "lucide-react";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import { sectionDefaultCopy } from "../lib/default-copy";
import { useState } from "react";
import { Button, Select } from "@/shared/components/ui";
import { LayoutThumbnail, SurfaceChoices, TextField } from "./LayoutChoices";
import {
  SECTION_REGISTRY,
  LAYOUT_VARIANTS,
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
  onChangeLayout,
  moveUp,
  moveDown,
  first,
  last,
}: {
  section: SectionConfig;
  inventory: LayoutInventory;
  patch: (patch: Partial<SectionConfig>) => void;
  duplicate: () => void;
  remove: () => void;
  canRemove: boolean;
  canDuplicate: boolean;
  onChangeLayout: () => void;
  moveUp: () => void;
  moveDown: () => void;
  first: boolean;
  last: boolean;
}) {
  const [tab, setTab] = useState("content");
  const [query, setQuery] = useState("");
  const definition = SECTION_REGISTRY[s.type];
  const effectiveCopy = sectionDefaultCopy(s, inventory);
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
        <h2>Настройки раздела</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={s.enabled ? "Скрыть раздел" : "Показать раздел"}
          aria-pressed={s.enabled}
          disabled={s.type === "pageContent"}
          onClick={() => patch({ enabled: !s.enabled })}
        >
          {s.enabled ? <Eye size={17} /> : <EyeOff size={17} />}
        </Button>
      </div>
      <h3 className="studio-inspector-title">{sectionName(s)}</h3>
      <nav className="studio-inspector-tabs" aria-label="Настройки раздела">
        {(
          [
            ["content", "Содержание", FilePenLine],
            ["layout", "Макет", LayoutTemplate],
            ["source", "Источник", Layers],
          ] as const
        ).map(([key, label, Icon]) => (
          <Button
            key={key}
            variant="text"
            size="sm"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            <Icon size={14} aria-hidden="true" />
            {label}
          </Button>
        ))}
      </nav>
      <div className="composer-inspector-fields">
        <section hidden={tab !== "content"}>
          <TextField
            label="Название раздела"
            value={sectionName(s)}
            onChange={(name) => patch({ name })}
            maxLength={80}
          />
          {definition.fields.includes("copy") && (
            <>
              <TextField
                label="Заголовок раздела"
                value={effectiveCopy.title || ""}
                onChange={(v) => copy("title", v)}
              />
              <TextField
                label="Редакционная метка"
                value={effectiveCopy.eyebrow || ""}
                maxLength={70}
                onChange={(v) => copy("eyebrow", v)}
              />
              <label className="editor-field">
                Описание
                <textarea
                  rows={3}
                  maxLength={600}
                  value={effectiveCopy.description || ""}
                  onChange={(e) => copy("description", e.target.value)}
                />
              </label>
            </>
          )}
          {s.type === "pageContent" && (
            <p>Содержимое берётся со страницы сайта.</p>
          )}
        </section>

        {s.type !== "pageContent" && (
          <section hidden={tab !== "layout"}>
            <div className="studio-layout-card">
              <LayoutThumbnail
                section={s}
                variant={s.variant}
                surface={s.appearance.surface}
              />
              <strong>{LAYOUT_VARIANTS[s.variant].label}</strong>
              <Button size="sm" variant="tertiary" onClick={onChangeLayout}>
                Изменить
              </Button>
            </div>
            <h4>Поверхность</h4>
            <SurfaceChoices
              section={s}
              onChange={(surface) => patch({ appearance: { surface } })}
            />
          </section>
        )}
        {tab === "source" &&
          !definition.fields.includes("articles") &&
          !definition.fields.includes("issue") && (
            <p>Содержимое берётся из настроек этого раздела.</p>
          )}
        {(definition.fields.includes("articles") ||
          definition.fields.includes("issue")) && (
          <section hidden={tab !== "source"}>
            {definition.fields.includes("articles") && (
              <>
                <Select
                  label="Выбор статей"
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
                    { value: "latest", label: "Последние статьи" },
                    {
                      value: "selected",
                      label: "Выбранные статьи",
                    },
                    {
                      value: "latestByTopic",
                      label: "Последние по категории или тегу",
                    },
                  ]}
                />
                {s.contentSource.mode === "latestByTopic" && (
                  <Select
                    label="Категория или тег"
                    value={s.contentSource.topic}
                    onChange={(topic) => source({ topic })}
                    options={topics.map((value) => ({ value, label: value }))}
                  />
                )}
                {s.contentSource.mode === "selected" && (
                  <div className="composer-article-options">
                    <TextField
                      label="Найти статью"
                      value={query}
                      onChange={setQuery}
                      maxLength={100}
                    />
                    <p>Недоступные статьи заменяются опубликованными.</p>
                    {inventory.articles
                      .filter((a) =>
                        `${a.title} ${a.author}`
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                      )
                      .map((a) => (
                        <label key={a.id}>
                          <Checkbox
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
                Количество статей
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
                label="Выпуск"
                value={s.contentSource.issueId || "latest"}
                onChange={(id) =>
                  source({ issueId: id === "latest" ? undefined : id })
                }
                options={[
                  { value: "latest", label: "Последний выпуск" },
                  ...inventory.issues.map((i) => ({
                    value: i.id,
                    label: `${i.issueYear} / ${i.issueMonth} — ${i.fileName}`,
                  })),
                ]}
              />
            )}
          </section>
        )}
        {definition.fields.includes("copy") && (
          <section
            hidden={tab !== "content"}
            className="studio-inspector-group"
          >
            <h4>
              <Link2 size={14} /> Кнопка
            </h4>
            <TextField
              label="Текст кнопки"
              maxLength={60}
              value={effectiveCopy.ctaLabel || ""}
              onChange={(v) => copy("ctaLabel", v)}
            />
            <Select
              label="Адрес действия"
              value={s.copy.ctaHref || "default"}
              onChange={(v) => copy("ctaHref", v === "default" ? "" : v)}
              options={[
                { value: "default", label: "Исходная ссылка" },
                ...approvedCtaPaths.map((value) => ({ value, label: value })),
              ]}
            />
          </section>
        )}
        <section hidden={tab !== "layout"} className="studio-inspector-group">
          <h4>Положение и действия</h4>
          <div className="composer-actions">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Переместить выше"
              disabled={first}
              onClick={moveUp}
            >
              <ArrowUp size={16} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Переместить ниже"
              disabled={last}
              onClick={moveDown}
            >
              <ArrowDown size={16} />
            </Button>
          </div>
          <p>{definition.description}</p>
          <div className="composer-actions">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canDuplicate}
              onClick={duplicate}
            >
              <Copy size={15} aria-hidden="true" /> Дублировать
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!canRemove}
              onClick={remove}
            >
              <Trash2 size={15} aria-hidden="true" /> Удалить раздел
            </Button>
          </div>
          {!canRemove && (
            <p>Этот раздел содержит основное содержимое страницы.</p>
          )}
        </section>
      </div>
    </>
  );
}
