"use client";
import { useId, useRef, useState, useTransition } from "react";
import { Check, CircleHelp, Pencil } from "lucide-react";
import { Button } from "@/shared/components/ui";
import { updateArticleViewSettingsAction } from "../server/article-view-actions";
import { MAX_ARTICLE_VIEWS } from "../lib/article-views";
import type { ArticleViewSettings } from "./ArticleViewSettingsForm";
export function ViewsHelp() {
  return (
    <details className="workspace-help">
      <summary aria-label="Как считаются просмотры">
        <CircleHelp size={14} />
      </summary>
      <p>
        Измеренные просмотры продолжают считаться всегда. Слева — измеренное
        число, справа — заданное вручную. Выберите переключатель, введите
        значение и сохраните.
      </p>
    </details>
  );
}
export function ArticleInlineViews({
  article,
}: {
  article: ArticleViewSettings & { title: string };
}) {
  const id = useId();
  const [mode, setMode] = useState(article.viewCountMode);
  const [manual, setManual] = useState(String(article.manualViews));
  const [confirmedManual, setConfirmedManual] = useState(
    String(article.manualViews),
  );
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  function save(next: "actual" | "manual") {
    const previousMode = mode;
    setMode(next);
    const data = new FormData();
    data.set("viewCountMode", next);
    data.set("manualViews", next === "actual" ? confirmedManual : manual);
    setMessage("");
    startTransition(async () => {
      try {
        const result = await updateArticleViewSettingsAction(
          article.id,
          { status: "idle" },
          data,
        );
        if (result.status === "success") {
          setMode(next);
          if (next === "manual") setConfirmedManual(manual);
          setEditing(false);
        } else {
          setMode(previousMode);
          setMessage(result.message || "Не удалось сохранить");
        }
      } catch {
        setMode(previousMode);
        setMessage("Не удалось сохранить. Повторите попытку.");
      }
    });
  }
  return (
    <div className="article-inline-counts" aria-busy={pending}>
      <div role="group" aria-label={`Просмотры: ${article.title}`}>
        <label className={mode === "actual" ? "is-selected" : ""}>
          <input
            type="radio"
            name={id}
            checked={mode === "actual"}
            disabled={pending}
            onChange={() => save("actual")}
            aria-label="Использовать измеренные просмотры"
          />
          {article.views.toLocaleString("ru-RU")}
        </label>
        {(editing || article.manualViews > 0 || mode === "manual") && (
          <div
            className={
              mode === "manual" ? "is-selected manual-count" : "manual-count"
            }
          >
            <input
              type="radio"
              name={id}
              checked={mode === "manual"}
              disabled={pending}
              onChange={() => {
                setEditing(true);
                requestAnimationFrame(() => input.current?.focus());
              }}
              aria-label="Использовать заданные просмотры"
            />
            <input
              ref={input}
              className="article-count-input"
              aria-label="Заданные просмотры"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_ARTICLE_VIEWS}
              value={manual}
              disabled={pending}
              onFocus={() => setEditing(true)}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  save("manual");
                }
                if (e.key === "Escape") {
                  setManual(confirmedManual);
                  setEditing(false);
                }
              }}
            />
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          disabled={pending}
          aria-label={editing ? "Сохранить просмотры" : "Задать просмотры"}
          title={editing ? "Сохранить" : "Изменить"}
          onClick={() => {
            if (editing) save("manual");
            else {
              setEditing(true);
              requestAnimationFrame(() => input.current?.focus());
            }
          }}
        >
          {editing ? <Check size={15} /> : <Pencil size={13} />}
        </Button>
      </div>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
