"use client";
import { useState, useTransition } from "react";
import { Check, Plus, X } from "lucide-react";
import { Button, FormField } from "@/shared/components/ui";
import { categoryColors } from "../lib/category-colors";
import { CategoryPill } from "./CategoryPill";
import { saveCategorySettings } from "../server/category-actions";
export function CategorySettings({
  initial,
}: {
  initial: { name: string; color: string; subcategories: string[] }[];
}) {
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [tag, setTag] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const row = rows[selected];
  function patch(value: Partial<typeof row>) {
    setRows(rows.map((r, i) => (i === selected ? { ...r, ...value } : r)));
    setMessage("");
  }
  return (
    <div className="category-settings">
      <nav aria-label="Категории">
        {rows.map((r, i) => (
          <Button
            variant="ghost"
            key={r.name}
            aria-pressed={selected === i}
            onClick={() => {
              setSelected(i);
              setMessage("");
            }}
          >
            <CategoryPill name={r.name} color={r.color} />
            <span>{r.subcategories.length}</span>
          </Button>
        ))}
      </nav>
      <section className="workspace-panel">
        <header className="workspace-panel-heading">
          <h2>{row.name}</h2>
          <Button
            disabled={pending}
            isLoading={pending}
            loadingLabel="Сохранение"
            onClick={() =>
              start(async () => {
                const result = await saveCategorySettings(row);
                setMessage(result.error || "Сохранено");
              })
            }
          >
            Сохранить
          </Button>
        </header>
        <div className="category-settings-fields">
          <fieldset>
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
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (tag.trim())
                      patch({
                        subcategories: [
                          ...new Set([...row.subcategories, tag.trim()]),
                        ],
                      });
                    setTag("");
                  }
                }}
              />
              <Button
                variant="warm"
                aria-label="Добавить подкатегорию"
                disabled={!tag.trim()}
                onClick={() => {
                  patch({
                    subcategories: [
                      ...new Set([...row.subcategories, tag.trim()]),
                    ],
                  });
                  setTag("");
                }}
              >
                <Plus size={16} />
              </Button>
            </div>
          </FormField>
          <ul className="category-subcategories">
            {row.subcategories.map((t) => (
              <li key={t}>
                <CategoryPill name={t} color={row.color} />
                <Button
                  variant="ghost"
                  size="icon"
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
          {message && <p role="status">{message}</p>}
        </div>
      </section>
    </div>
  );
}
