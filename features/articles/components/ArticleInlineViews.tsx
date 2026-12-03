"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, CircleHelp, LoaderCircle, AlertCircle } from "lucide-react";
import { Button } from "@/shared/components/ui";
import { updateArticleViewSettingsAction } from "../server/article-view-actions";
import { MAX_ARTICLE_VIEWS } from "../lib/article-views";
import type { ArticleViewSettings } from "./ArticleViewSettingsForm";
export function ViewsHelp() {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function place() {
      if (!panel.current?.matches(":popover-open") || !trigger.current) return;
      const rect = trigger.current.getBoundingClientRect();
      panel.current.style.left = `${Math.max(12, Math.min(rect.right - panel.current.offsetWidth, window.innerWidth - panel.current.offsetWidth - 12))}px`;
      panel.current.style.top = `${Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - panel.current.offsetHeight - 12))}px`;
    }
    const node = panel.current;
    node?.addEventListener("toggle", place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      node?.removeEventListener("toggle", place);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, []);
  return (
    <span className="article-views-help">
      <Button
        ref={trigger}
        variant="text"
        size="icon"
        popoverTarget={id}
        aria-label="Как считаются просмотры"
        title="Как считаются просмотры"
      >
        <CircleHelp size={16} aria-hidden="true" />
      </Button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        className="article-views-help-panel"
      >
        <h3>Как считаются просмотры</h3>
        <p>
          Факт продолжает считаться всегда. Нажмите, чтобы выбрать источник.
          Повторное нажатие «Вручную» открывает редактирование. Значение
          сохраняется после паузы или выхода из поля.
        </p>
      </div>
    </span>
  );
}
type Mode = "actual" | "manual";
export function ArticleInlineViews({
  article,
}: {
  article: ArticleViewSettings & { title: string };
}) {
  const [mode, setMode] = useState<Mode>(article.viewCountMode);
  const [manual, setManual] = useState(String(article.manualViews));
  const [savedManual, setSavedManual] = useState(article.manualViews);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState<{
    mode: Mode;
    status: "idle" | "saving" | "saved" | "error";
    message: string;
  }>({ mode: article.viewCountMode, status: "idle", message: "" });
  const confirmed = useRef({
    mode: article.viewCountMode,
    manual: String(article.manualViews),
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const pending = feedback.status === "saving";
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    }
  }, [editing]);
  useEffect(() => {
    if (feedback.status !== "saved") return;
    const id = setTimeout(
      () =>
        setFeedback((f) =>
          f.status === "saved" ? { ...f, status: "idle" } : f,
        ),
      1800,
    );
    return () => clearTimeout(id);
  }, [feedback.status]);
  async function save(next: Mode, value = manual) {
    if (timer.current) clearTimeout(timer.current);
    if (busy.current) return;
    if (
      next === "manual" &&
      (!/^\d+$/.test(value) ||
        !Number.isSafeInteger(Number(value)) ||
        Number(value) > MAX_ARTICLE_VIEWS)
    ) {
      setFeedback({
        mode: next,
        status: "error",
        message: `Введите целое число от 0 до ${MAX_ARTICLE_VIEWS}.`,
      });
      return;
    }
    if (
      next === confirmed.current.mode &&
      (next === "actual" || Number(value) === Number(confirmed.current.manual))
    ) {
      setMode(next);
      setFeedback({ mode: next, status: "idle", message: "" });
      return;
    }
    busy.current = true;
    setMode(next);
    setFeedback({ mode: next, status: "saving", message: "Сохранение…" });
    const data = new FormData();
    data.set("viewCountMode", next);
    data.set(
      "manualViews",
      next === "manual" ? value : confirmed.current.manual,
    );
    try {
      const result = await updateArticleViewSettingsAction(
        article.id,
        { status: "idle" },
        data,
      );
      if (result.status !== "success")
        throw new Error(
          result.message || "Не удалось сохранить. Повторите попытку.",
        );
      confirmed.current = {
        mode: next,
        manual:
          next === "manual" ? String(Number(value)) : confirmed.current.manual,
      };
      setManual(confirmed.current.manual);
      setSavedManual(Number(confirmed.current.manual));
      setFeedback({
        mode: next,
        status: "saved",
        message: "Счётчик сохранён.",
      });
    } catch (error) {
      setMode(confirmed.current.mode);
      setFeedback({
        mode: next,
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Не удалось сохранить. Повторите попытку.",
      });
    } finally {
      busy.current = false;
    }
  }
  return (
    <div className="article-view-control" aria-busy={pending}>
      <div
        className="article-view-segments"
        role="group"
        aria-label={`Просмотры: ${article.title}`}
      >
        {(["actual", "manual"] as const).map((source) => (
          <div
            key={source}
            className="article-view-segment"
            data-selected={mode === source}
            data-save={feedback.mode === source ? feedback.status : "idle"}
          >
            <Button
              className="article-view-source"
              variant="ghost"
              disabled={pending}
              aria-pressed={mode === source}
              aria-label={
                source === "actual"
                  ? `Факт ${article.views.toLocaleString("ru-RU")}: Использовать измеренные просмотры`
                  : `Вручную ${savedManual.toLocaleString("ru-RU")}: Использовать заданные просмотры`
              }
              onClick={() => {
                if (source === "manual" && mode === "manual") setEditing(true);
                else {
                  setEditing(false);
                  void save(source);
                }
              }}
            >
              <span>{source === "actual" ? "Факт" : "Вручную"}</span>{" "}
              <strong
                style={
                  source === "manual" && editing
                    ? { visibility: "hidden" }
                    : undefined
                }
              >
                {source === "actual"
                  ? article.views.toLocaleString("ru-RU")
                  : savedManual.toLocaleString("ru-RU")}
              </strong>
            </Button>
            {source === "manual" && editing && (
              <input
                ref={input}
                className="article-view-input"
                aria-label="Заданные просмотры"
                aria-invalid={feedback.status === "error"}
                inputMode="numeric"
                autoComplete="off"
                value={manual}
                disabled={pending}
                onChange={(e) => {
                  const value = e.target.value;
                  setManual(value);
                  if (timer.current) clearTimeout(timer.current);
                  timer.current = setTimeout(
                    () => void save("manual", value),
                    750,
                  );
                }}
                onBlur={() => {
                  if (!busy.current) {
                    void save("manual");
                    setEditing(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void save("manual");
                    setEditing(false);
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    if (timer.current) clearTimeout(timer.current);
                    setManual(confirmed.current.manual);
                    setEditing(false);
                  }
                }}
              />
            )}
            <span className="article-view-save" aria-hidden="true">
              {feedback.mode === source &&
                (pending ? (
                  <LoaderCircle className="quiet-spinner" size={12} />
                ) : feedback.status === "saved" ? (
                  <Check size={12} />
                ) : feedback.status === "error" ? (
                  <AlertCircle size={12} />
                ) : null)}
            </span>
          </div>
        ))}
      </div>
      <p
        className={
          feedback.status === "error" ? "article-view-error" : "sr-only"
        }
        role={feedback.status === "error" ? "alert" : "status"}
      >
        {feedback.message}
      </p>
      {feedback.status === "error" && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void save(feedback.mode)}
        >
          Повторить
        </Button>
      )}
    </div>
  );
}
