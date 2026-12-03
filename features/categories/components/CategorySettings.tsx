"use client";
import { useState, useTransition } from "react";
import { Check, Plus, X } from "lucide-react";
import { Button, ConfirmDialog, FormField } from "@/shared/components/ui";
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
  const [saved, setSaved] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [child, setChild] = useState<string | null>(null);
  const [tag, setTag] = useState("");
  const [query, setQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const row = rows[selected];
  const dirty =
    row &&
    JSON.stringify(row) !==
      JSON.stringify(saved.find((r) => r.name === row.name));
  const color = child ? row.subcategoryColors[child] || row.color : row?.color;
  const matches = (name: string) =>
    name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  function patch(value: Partial<CategorySettingsValue>) {
    setRows(rows.map((r, i) => (i === selected ? { ...r, ...value } : r)));
    setMessage("");
  }
  function chooseColor(value: string) {
    if (!child) patch({ color: value });
    else {
      const colors = { ...row.subcategoryColors };
      if (value) colors[child] = value;
      else delete colors[child];
      patch({ subcategoryColors: colors });
    }
  }
  function addSubcategory() {
    const name = tag.trim();
    if (
      !name ||
      row.subcategories.some(
        (t) => t.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    )
      return;
    patch({ subcategories: [...row.subcategories, name] });
    setChild(name);
    setTag("");
    setQuery("");
  }
  async function save(value: CategorySettingsValue, added = false) {
    try {
      const result = await saveCategorySettings(value);
      setFailed(Boolean(result.error));
      setMessage(result.error || "Сохранено");
      if (!result.error) {
        setSaved((previous) => [
          ...previous.filter((r) => r.name !== value.name),
          value,
        ]);
        if (added) {
          setRows([...rows, value]);
          setSelected(rows.length);
          setChild(null);
          setNewName("");
          setAdding(false);
          setQuery("");
        }
      }
    } catch {
      setFailed(true);
      setMessage("Не удалось сохранить. Повторите попытку.");
    }
  }
  return (
    <div className="category-settings category-ribbon-workspace">
      <div className="category-toolbar">
        <FormField
          id="category-search"
          label="Найти категорию или подкатегорию"
        >
          <input
            className="input-control"
            id="category-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </FormField>
        <span className="workspace-note">
          {rows.length} категорий ·{" "}
          {rows.reduce((sum, r) => sum + r.subcategories.length, 0)}{" "}
          подкатегорий
        </span>
        <Button
          variant="secondary"
          aria-expanded={adding}
          onClick={() => setAdding(!adding)}
          disabled={pending}
        >
          <Plus size={16} />
          Новая категория
        </Button>
      </div>
      {adding && (
        <form
          className="category-create-form"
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
          <FormField id="category-new" label="Название категории">
            <input
              autoFocus
              className="input-control"
              id="category-new"
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              disabled={pending}
            />
          </FormField>
          <Button
            type="submit"
            disabled={
              pending ||
              !newName.trim() ||
              rows.some(
                (r) => r.name.toLowerCase() === newName.trim().toLowerCase(),
              )
            }
          >
            Добавить категорию
          </Button>
          <Button
            variant="tertiary"
            onClick={() => setAdding(false)}
            disabled={pending}
          >
            Отмена
          </Button>
        </form>
      )}
      <nav className="category-ribbon" aria-label="Категории">
        {rows.map(
          (r, i) =>
            (matches(r.name) || r.subcategories.some(matches)) && (
              <Button
                variant="ghost"
                key={r.name}
                disabled={pending}
                aria-pressed={selected === i}
                onClick={() => {
                  setSelected(i);
                  setChild(null);
                  setTag("");
                  setMessage("");
                }}
              >
                <span
                  className="category-color-chip"
                  style={{ background: r.color }}
                  aria-hidden="true"
                />
                <strong>{r.name}</strong>
                <span>{r.subcategories.length}</span>
              </Button>
            ),
        )}
        {!rows.some(
          (r) => matches(r.name) || r.subcategories.some(matches),
        ) && (
          <p className="workspace-note">
            Категории не найдены. Измените поиск.
          </p>
        )}
      </nav>
      {row && (
        <section className="workspace-panel category-detail">
          <header className="workspace-panel-heading">
            <div className="category-detail-title">
              <span
                className="category-color-chip"
                style={{ background: row.color }}
                aria-hidden="true"
              />
              <h2>{row.name}</h2>
            </div>
            <div className="category-save">
              <span
                className={
                  failed ? "interaction-feedback is-error" : "workspace-note"
                }
                role={failed ? "alert" : "status"}
              >
                {pending
                  ? "Сохранение…"
                  : message ||
                    (dirty ? "Есть несохранённые изменения" : "Без изменений")}
              </span>
              <Button
                disabled={pending || !dirty}
                isLoading={pending}
                loadingLabel="Сохранение"
                onClick={() => start(() => save(row))}
              >
                Сохранить
              </Button>
            </div>
          </header>
          <div className="category-detail-body">
            <section className="category-children" aria-label="Подкатегории">
              <h3>
                Подкатегории <span>{row.subcategories.length}</span>
              </h3>
              <ul>
                {row.subcategories
                  .filter((t) => matches(row.name) || matches(t))
                  .map((t) => (
                    <li key={t} data-selected={child === t}>
                      <Button
                        variant="text"
                        aria-pressed={child === t}
                        disabled={pending}
                        onClick={() => setChild(t)}
                      >
                        <span
                          className="category-color-chip"
                          style={{
                            background: row.subcategoryColors[t] || row.color,
                          }}
                          aria-hidden="true"
                        />
                        {t}
                      </Button>
                      <small>
                        {row.subcategoryColors[t] ? "Свой цвет" : "Наследуется"}
                      </small>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={pending}
                        aria-label={`Убрать ${t} из списка`}
                        onClick={() => setRemove(t)}
                      >
                        <X size={15} />
                      </Button>
                    </li>
                  ))}
              </ul>
              {!row.subcategories.length && (
                <p className="workspace-note statistics-note">
                  Подкатегорий пока нет.
                </p>
              )}
              <form
                className="category-add-subcategory"
                onSubmit={(e) => {
                  e.preventDefault();
                  addSubcategory();
                }}
              >
                <FormField id="subcategory-name" label="Подкатегории">
                  <input
                    className="input-control"
                    id="subcategory-name"
                    placeholder="Новая подкатегория"
                    value={tag}
                    maxLength={60}
                    disabled={pending || row.subcategories.length >= 40}
                    onChange={(e) => setTag(e.target.value)}
                  />
                </FormField>
                <Button
                  type="submit"
                  variant="secondary"
                  aria-label="Добавить подкатегорию"
                  disabled={
                    pending ||
                    !tag.trim() ||
                    row.subcategories.length >= 40 ||
                    row.subcategories.some(
                      (t) => t.toLowerCase() === tag.trim().toLowerCase(),
                    )
                  }
                >
                  <Plus size={16} />
                </Button>
              </form>
            </section>
            <aside
              className="category-color-studio"
              aria-label="Цвет и предпросмотр"
            >
              <Button
                variant="text"
                onClick={() => setChild(null)}
                aria-pressed={child === null}
              >
                {row.name}
              </Button>
              {child && <h3>{child}</h3>}
              <fieldset disabled={pending}>
                <legend>
                  {child ? "Цвет подкатегории" : "Цвет категории"}
                </legend>
                <div className="category-swatches">
                  {categoryColors.map((value) => (
                    <Button
                      key={value}
                      variant="ghost"
                      size="icon"
                      aria-label={`Цвет ${value}`}
                      aria-pressed={color === value}
                      style={{ background: value, color: "#fff" }}
                      onClick={() => chooseColor(value)}
                    >
                      {color === value && <Check size={18} />}
                    </Button>
                  ))}
                </div>
              </fieldset>
              {child && (
                <Button
                  variant="secondary"
                  disabled={pending}
                  aria-pressed={!row.subcategoryColors[child]}
                  onClick={() => chooseColor("")}
                >
                  Как у категории
                </Button>
              )}
              <div className="category-color-preview">
                <span>Предпросмотр</span>
                <CategoryPill name={child || row.name} color={color} />
              </div>
            </aside>
          </div>
        </section>
      )}
      <ConfirmDialog
        locale="ru"
        open={!!remove}
        title="Убрать подкатегорию?"
        description={`«${remove || ""}» будет убрана из настроек после сохранения. Теги существующих статей сохранятся.`}
        confirmLabel="Убрать из списка"
        cancelLabel="Отмена"
        onCancel={() => setRemove(null)}
        onConfirm={() => {
          const colors = { ...row.subcategoryColors };
          delete colors[remove!];
          patch({
            subcategories: row.subcategories.filter((t) => t !== remove),
            subcategoryColors: colors,
          });
          if (child === remove) setChild(null);
          setRemove(null);
        }}
      />
    </div>
  );
}
