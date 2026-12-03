"use client";

import { Checkbox } from "@/shared/components/ui/Checkbox";
import { sectionDefaultCopy } from "../lib/default-copy";
import { useState } from "react";
import { Button, Select } from "@/shared/components/ui";
import { SurfaceChoices, TextField } from "./LayoutChoices";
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
        <h2>{sectionName(s)}</h2>
      </div>
      <div className="composer-inspector-fields">
        <div className="composer-section-meta">
          <span>{definition.label}</span>
          <label>
            <Checkbox
              
              checked={s.enabled}
              disabled={s.type === "pageContent"}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />{" "}
            Виден
          </label>
        </div>
        <details open>
          <summary>Содержание</summary>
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
            <p>
              Содержимое берётся со страницы сайта.
            </p>
          )}
        </details>

        {s.type !== "pageContent" && (
          <details open>
            <summary>Оформление</summary>
            <SurfaceChoices
              section={s}
              onChange={(surface) => patch({ appearance: { surface } })}
            />
          </details>
        )}
        {(definition.fields.includes("articles") ||
          definition.fields.includes("issue")) && (
          <details open>
            <summary>Источник содержимого</summary>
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
                    <p>
                      Недоступные статьи заменяются опубликованными.
                    </p>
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
          </details>
        )}
        {definition.fields.includes("copy") && (
          <details>
            <summary>Действия</summary>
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
          </details>
        )}
        <details>
          <summary>Дополнительные настройки</summary>
          <p>
            ID раздела: <code>{s.id}</code>
          </p>
          <p>{definition.description}</p>
          <div className="composer-actions">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canDuplicate}
              onClick={duplicate}
            >
              Дублировать
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!canRemove}
              onClick={remove}
            >
              Удалить раздел
            </Button>
          </div>
          {!canRemove && (
            <p>Этот раздел содержит основное содержимое страницы.</p>
          )}
        </details>
      </div>
    </>
  );
}
