"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import {
  MAX_ARTICLE_VIEWS,
  type ArticleViewMode,
} from "@/features/articles/lib/article-views";
import {
  updateArticleViewSettingsAction,
  type ArticleViewSettingsState,
} from "@/features/articles/server/article-view-actions";
import type { Article } from "@/features/articles/types/article";
import { Button, FormField, Select } from "@/shared/components/ui";

export type ArticleViewSettings = Pick<
  Article,
  "id" | "views" | "manualViews" | "viewCountMode"
>;
export function ArticleViewSettingsForm({
  article,
  compact = false,
  onSaved,
  onCancel,
}: {
  article: ArticleViewSettings;
  compact?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const headingId = `${id}-heading`;
  const modeId = `${id}-mode`;
  const manualId = `${id}-manual`;
  const [mode, setMode] = useState(article.viewCountMode);
  const [manualViews, setManualViews] = useState(String(article.manualViews));
  const [changed, setChanged] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ArticleViewSettingsState, data: FormData) => {
      const result = await updateArticleViewSettingsAction(
        article.id,
        previous,
        data,
      );
      if (result.status === "success") onSaved?.();
      return result;
    },
    { status: "idle" } as ArticleViewSettingsState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.fieldErrors) {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    }
  }, [state]);
  const errors = changed ? {} : state.fieldErrors;

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      aria-labelledby={headingId}
      aria-busy={pending}
      className={
        compact
          ? "article-inline-views-form"
          : "mb-8 border-y border-black/15 py-5"
      }
      onSubmit={() => setChanged(false)}
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-sm font-semibold">
          Просмотры статьи
        </h2>
        <p className="text-sm">
          Измеренные просмотры:{" "}
          <strong>
            {(state.actualViews ?? article.views).toLocaleString("en-US")}
          </strong>
        </p>
      </div>
      <div
        className={
          compact
            ? "grid items-start gap-5"
            : "grid items-start gap-5 md:grid-cols-[1fr_1fr_auto]"
        }
      >
        <FormField
          id={modeId}
          label="Источник счётчика"
          error={errors?.viewCountMode}
          help="Измерение продолжается в обоих режимах."
        >
          <Select
            id={modeId}
            name="viewCountMode"
            value={mode}
            disabled={pending}
            invalid={Boolean(errors?.viewCountMode)}
            ariaDescribedBy={
              errors?.viewCountMode ? `${modeId}-error` : `${modeId}-help`
            }
            onChange={(value) => {
              setMode(value as ArticleViewMode);
              setChanged(true);
            }}
            options={[
              { label: "Измеренные просмотры", value: "actual" },
              { label: "Заданные просмотры", value: "manual" },
            ]}
          />
        </FormField>
        <FormField
          id={manualId}
          label="Заданное число просмотров"
          error={errors?.manualViews}
          help="Отображается при ручном режиме."
        >
          <input
            id={manualId}
            name="manualViews"
            className="article-form-control"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_ARTICLE_VIEWS}
            step={1}
            readOnly={pending}
            value={manualViews}
            aria-invalid={Boolean(errors?.manualViews)}
            aria-describedby={
              errors?.manualViews ? `${manualId}-error` : `${manualId}-help`
            }
            onChange={(event) => {
              setManualViews(event.target.value);
              setChanged(true);
            }}
          />
        </FormField>
        <div className="article-view-save-actions">
          {onCancel && (
            <Button variant="tertiary" disabled={pending} onClick={onCancel}>
              Отмена
            </Button>
          )}
          <Button
            type="submit"
            className={compact ? undefined : "md:mt-6"}
            disabled={pending}
            feedback={!changed ? state.status : "idle"}
            feedbackLabel={state.message}
            isLoading={pending}
            loadingLabel="Сохранение…"
          >
            Сохранить счётчик
          </Button>
        </div>
      </div>
      {!changed && state.message ? (
        <p
          className={`mt-3 text-sm ${state.status === "error" ? "text-red-700" : "text-black/70"}`}
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
