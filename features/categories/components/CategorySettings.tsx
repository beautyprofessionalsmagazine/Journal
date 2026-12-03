"use client";
import { useState, useTransition } from "react";
import { Check, Plus, X } from "lucide-react";
import { Button, FormField, Select } from "@/shared/components/ui";
import { categoryColors } from "../lib/category-colors";
import { CategoryPill } from "./CategoryPill";
import { saveCategorySettings } from "../server/category-actions";
import type { CategorySettingsValue } from "../types/category-settings";
export function CategorySettings({
  initial,
}: {
  initial: CategorySettingsValue[];
}) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [tag, setTag] = useState("");
  const [newName, setNewName] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const row = rows[selected];
  function patch(value: Partial<CategorySettingsValue>) {
    setRows(rows.map((r, i) => (i === selected ? { ...r, ...value } : r)));
    setMessage("");
  }
  function addSubcategory() {
    if (tag.trim())
      patch({
        subcategories: [...new Set([...row.subcategories, tag.trim()])],
      });
    setTag("");
  }
  async function save(value: CategorySettingsValue, added = false) {
    try {
      const result = await saveCategorySettings(value);
      setFailed(Boolean(result.error));
      setMessage(result.error || "Сохранено");
      if (!result.error && added) {
        setRows([...rows, value]);
        setSelected(rows.length);
        setNewName("");
      }
    } catch {
      setFailed(true);
      setMessage("Не удалось сохранить. Повторите попытку.");
    }
  }
  return (
    <div className="category-settings">
      <nav aria-label="Категории">
        {rows.map((r, i) => (
          <Button
            variant="ghost"
            key={r.name}
            disabled={pending}
            aria-pressed={selected === i}
            onClick={() => {
              setSelected(i);
              setTag("");
              setMessage("");
            }}
          >
            <CategoryPill name={r.name} color={r.color} />
            <span>{r.subcategories.length}</span>
          </Button>
        ))}
        <form
          className="category-add"
          onSubmit={(e) => {
            e.preventDefault();
            start(() =>
              save(
                {
                  name: newName.trim(),
                  color: categoryColors[0],
                  subcategories: [],
                  subcategoryColors: {},
                },
                true,
              ),
            );
          }}
        >
          <FormField id="category-new" label="Новая категория">
            <input
              className="input-control"
              id="category-new"
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </FormField>
          <Button
            variant="secondary"
            disabled={
              pending ||
              !newName.trim() ||
              rows.some(
                (r) => r.name.toLowerCase() === newName.trim().toLowerCase(),
              )
            }
            type="submit"
          >
            <Plus size={15} />
            Добавить категорию
          </Button>
        </form>
      </nav>
      {row && (
        <section className="workspace-panel">
          <header className="workspace-panel-heading">
            <h2>{row.name}</h2>
            <Button
              disabled={pending}
              isLoading={pending}
              loadingLabel="Сохранение"
              onClick={() => start(() => save(row))}
            >
              Сохранить
            </Button>
          </header>
          <div className="category-settings-fields">
            <fieldset disabled={pending}>
              <legend>Цвет категории</legend>
              <div className="category-swatches">
                {categoryColors.map((color) => (
                  <Button
                    key={color}
                    variant="ghost"
                    size="icon"
                    aria-label={`Цвет ${color}`}
                    aria-pressed={row.color === color}
                    style={{ background: color, color: "#fff" }}
                    onClick={() => patch({ color })}
                  >
                    {row.color === color && <Check size={18} />}
                  </Button>
                ))}
              </div>
            </fieldset>
            <FormField id="subcategory-name" label="Подкатегории">
              <div className="flex gap-2">
                <input
                  className="input-control"
                  id="subcategory-name"
                  value={tag}
                  maxLength={60}
                  disabled={pending}
                  onChange={(e) => setTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSubcategory();
                    }
                  }}
                />
                <Button
                  variant="warm"
                  aria-label="Добавить подкатегорию"
                  disabled={pending || !tag.trim()}
                  onClick={addSubcategory}
                >
                  <Plus size={16} />
                </Button>
              </div>
            </FormField>
            <ul className="category-subcategories">
              {row.subcategories.map((t, i) => (
                <li key={t}>
                  <CategoryPill
                    name={t}
                    color={row.subcategoryColors[t] || row.color}
                  />
                  <Select
                    id={`subcategory-color-${i}`}
                    ariaLabel={`Цвет подкатегории ${t}`}
                    value={row.subcategoryColors[t] || ""}
                    disabled={pending}
                    options={[
                      { value: "", label: "Как у категории" },
                      ...categoryColors.map((c) => ({ value: c, label: c })),
                    ]}
                    onChange={(color) =>
                      patch({
                        subcategoryColors: {
                          ...row.subcategoryColors,
                          [t]: color || row.color,
                        },
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={pending}
                    aria-label={`Убрать ${t} из списка`}
                    onClick={() =>
                      patch({
                        subcategories: row.subcategories.filter((x) => x !== t),
                      })
                    }
                  >
                    <X size={13} />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {message && (
        <p
          className={`interaction-feedback ${failed ? "is-error" : "is-success"}`}
          role={failed ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
