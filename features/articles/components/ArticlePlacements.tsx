"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  AlertCircle,
  LoaderCircle,
  FileText,
  GalleryHorizontalEnd,
  ChevronDown,
  PenLine,
  WandSparkles,
  Minus,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { Button, ButtonLink, TextLink } from "@/shared/components/ui";
import { chooseFeature } from "@/features/site-layout/server/feature-action";
import { saveArticleAds } from "../server/article-placement-actions";
import type { ArticleAdSetting } from "@/features/advertising/lib/article-slots";
import "./article-placements.css";

export function WidePick({
  articleId,
  version,
  selected,
}: {
  articleId: string;
  version: number;
  selected: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const label = selected
    ? "Эта статья — в широкой секции на главной. Нажмите, чтобы вернуть автовыбор"
    : "Широкая секция на главной: показать эту статью большой полосой";
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(timeout);
  }, [message]);
  async function save() {
    setPending(true);
    try {
      const result = await chooseFeature({
        articleId: selected ? null : articleId,
        version,
      });
      setMessage(
        result.error ??
          (selected
            ? "Включён автовыбор статьи."
            : "Статья выбрана для широкой секции."),
      );
    } catch {
      setMessage("Не удалось сохранить выбор. Обновите страницу.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <Button
        className="wide-pick"
        variant="ghost"
        size="icon"
        aria-pressed={selected}
        aria-label={label}
        data-tip={label}
        disabled={pending}
        onClick={save}
      >
        {pending ? (
          <LoaderCircle size={16} />
        ) : (
          <GalleryHorizontalEnd size={16} />
        )}
      </Button>
      <span className="article-pick-notice" role="status">
        {message}
      </span>
    </>
  );
}

const plural = new Intl.PluralRules("ru");
function units(n: number, forms: string[]) {
  const rule = plural.select(n);
  return n + " " + forms[rule === "one" ? 0 : rule === "few" ? 1 : 2];
}

export function ArticlePlacements({
  articleId,
  href,
  initial,
}: {
  articleId: string;
  href: string;
  initial: ArticleAdSetting & { markers: number; max: number; ready: boolean };
}) {
  const { markers, max, ready } = initial;
  const [setting, setSetting] = useState<ArticleAdSetting>({
    mode: initial.mode,
    count: initial.count,
  });
  const confirmed = useRef(setting);
  const sequence = useRef(0);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const manual = setting.mode === "manual";
  const n = manual ? markers : setting.count;
  const edit = href + "#ads";
  const { count } = setting;
  useEffect(() => {
    if (status !== "saved") return;
    const timeout = setTimeout(() => setStatus(""), 1800);
    return () => clearTimeout(timeout);
  }, [status]);
  async function save(mode: ArticleAdSetting["mode"], amount = count) {
    const next = { mode, count: Math.min(max, Math.max(0, amount)) };
    if (next.mode === setting.mode && next.count === count) return;
    const current = ++sequence.current;
    setSetting(next);
    setStatus("saving");
    try {
      const result = await saveArticleAds({ articleId, ...next });
      if (result.error) throw new Error(result.error);
      confirmed.current = next;
      if (current === sequence.current) setStatus("saved");
    } catch {
      if (current === sequence.current) {
        setSetting(confirmed.current);
        setStatus("error");
      }
    }
  }
  useEffect(() => {
    const el = panel.current!;
    const button = trigger.current!;
    function place() {
      if (!el.matches(":popover-open")) return;
      const rect = button.getBoundingClientRect();
      el.style.left =
        Math.max(
          8,
          Math.min(
            rect.left + rect.width / 2 - el.offsetWidth / 2,
            innerWidth - el.offsetWidth - 8,
          ),
        ) + "px";
      el.style.top =
        Math.max(
          8,
          rect.bottom + el.offsetHeight + 16 <= innerHeight
            ? rect.bottom + 6
            : rect.top - el.offsetHeight - 6,
        ) + "px";
    }
    function toggle() {
      const visible = el.matches(":popover-open");
      setOpen(visible);
      place();
      if (visible)
        el.querySelector<HTMLElement>("[aria-checked=true]")?.focus({
          preventScroll: true,
        });
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && el.matches(":popover-open")) {
        event.preventDefault();
        el.hidePopover();
        button.focus({ preventScroll: true });
      }
    }
    el.addEventListener("toggle", toggle);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("keydown", escape);
    return () => {
      el.removeEventListener("toggle", toggle);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  const step = (value: number) => save("auto", value);
  const autoDesc =
    count === 0 ? "без рекламы" : count === 1 ? "в середине" : "равномерно";
  return (
    <div className="article-placement" data-row-control>
      <span className="ad-glyph" aria-hidden="true">
        {Array.from({ length: Math.min(n, 6) }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      <Button
        ref={trigger}
        popoverTarget={id}
        className="ad-number"
        variant="ghost"
        disabled={!ready}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        aria-label={
          "Рекламных блоков: " +
          n +
          ", " +
          (manual ? "В тексте" : "Авто") +
          ". Изменить"
        }
      >
        {manual && <PenLine size={13} />}
        {n}
        <ChevronDown size={14} />
      </Button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label="Реклама в статье"
        className="ad-choice"
      >
        <div role="radiogroup" aria-label="Как ставить рекламу">
          {(["auto", "manual"] as const).map((mode) => {
            const auto = mode === "auto";
            return (
              <div className="placement-option" key={mode}>
                <Button
                  variant="ghost"
                  className="placement-radio"
                  role="radio"
                  aria-checked={mode === setting.mode}
                  onClick={() => save(mode)}
                  onKeyDown={(event) => {
                    if (
                      [
                        "ArrowUp",
                        "ArrowDown",
                        "ArrowRight",
                        "ArrowLeft",
                      ].includes(event.key)
                    ) {
                      event.preventDefault();
                      save(auto ? "manual" : "auto");
                      panel.current
                        ?.querySelectorAll<HTMLButtonElement>("[role=radio]")
                        [auto ? 1 : 0].focus();
                    }
                  }}
                >
                  <span className="placement-icon">
                    {auto ? <WandSparkles size={16} /> : <PenLine size={16} />}
                  </span>
                  <span>
                    <b>{auto ? "Авто" : "В тексте"}</b>
                    <small className={!auto && !markers ? "warning" : ""}>
                      {auto
                        ? autoDesc + " · до " + max
                        : markers
                          ? "по меткам · " + markers
                          : "меток нет"}
                    </small>
                  </span>
                </Button>
                {auto ? (
                  <div
                    className="ad-stepper"
                    role="spinbutton"
                    aria-label="Рекламных блоков, авто"
                    tabIndex={0}
                    aria-valuemin={0}
                    aria-valuemax={max}
                    aria-valuenow={count}
                    onKeyDown={(event) => {
                      const keys: Record<string, number> = {
                        ArrowUp: count + 1,
                        ArrowRight: count + 1,
                        ArrowDown: count - 1,
                        ArrowLeft: count - 1,
                        Home: 0,
                        End: max,
                      };
                      const value = /^[0-9]$/.test(event.key)
                        ? Number(event.key)
                        : keys[event.key];
                      if (typeof value === "number") {
                        event.preventDefault();
                        step(value);
                      }
                    }}
                  >
                    <Button
                      variant="ghost"
                      aria-label="Меньше"
                      tabIndex={-1}
                      disabled={!count}
                      onClick={() => step(count - 1)}
                    >
                      <Minus size={14} />
                    </Button>
                    <span>{count}</span>
                    <Button
                      variant="ghost"
                      aria-label="Больше"
                      tabIndex={-1}
                      disabled={count >= max}
                      onClick={() => step(count + 1)}
                    >
                      <Plus size={14} />
                    </Button>
                  </div>
                ) : (
                  <ButtonLink
                    className="marker-edit"
                    variant="ghost"
                    href={edit}
                    aria-label="Открыть редактор статьи на метках рекламы"
                  >
                    <FileText size={16} />
                    <span data-empty={!markers}>{markers}</span>
                  </ButtonLink>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <span className="placement-hint">
        {!ready ? (
          "Нужна миграция 0019"
        ) : manual ? (
          <TextLink href={edit} className={!markers ? "warning" : ""}>
            {markers
              ? units(markers, ["метка", "метки", "меток"]) + " · изменить"
              : "меток нет · поставить"}
            <ArrowUpRight size={12} />
          </TextLink>
        ) : count === 0 ? (
          "без рекламы"
        ) : count === 1 ? (
          "1 блок в середине"
        ) : (
          units(count, ["блок", "блока", "блоков"]) + " равномерно"
        )}
      </span>
      <span className="placement-feedback" role="status">
        {status === "saving" ? (
          <LoaderCircle className="quiet-spinner" size={15} />
        ) : status === "saved" ? (
          <Check size={15} />
        ) : status === "error" ? (
          <AlertCircle size={15} />
        ) : null}
        <span
          className={status === "error" ? "article-pick-notice" : "sr-only"}
        >
          {status === "saving"
            ? "Сохранение"
            : status === "saved"
              ? "Реклама сохранена"
              : status === "error"
                ? "Не удалось сохранить. Повторите попытку."
                : ""}
        </span>
      </span>
    </div>
  );
}
