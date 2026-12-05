"use client";
import { useState } from "react";
import { Button, Select } from "@/shared/components/ui";
import {
  defaultTypography,
  fontChoices,
  typographyStyle,
  type Typography,
} from "../lib/typography";
import type { Article } from "@/features/articles/types/article";
export function TypographySettings({
  value = defaultTypography,
  onChange,
  article,
  hero,
  info,
}: {
  value?: Typography;
  onChange: (value: Typography) => void;
  article?: Article;
  hero: string;
  info: string;
}) {
  const [preview, setPreview] = useState("hero");
  return (
    <section className="typography-settings">
      <h2>Шрифты сайта</h2>
      <p>
        Публикуются вместе с главной страницей. Панель редакции использует Unbounded и Instrument Sans.
      </p>
      <div className="typography-fields">
        {(
          [
            ["hero", "Главный экран"],
            ["display", "Большие заголовки"],
            ["heading", "Заголовки статей"],
            ["body", "Текст статей"],
            ["info", "Информационные разделы"],
          ] as const
        ).map(([key, label]) => (
          <Select
            key={key}
            id={`font-${key}`}
            label={label}
            options={fontChoices}
            value={value[key]}
            onChange={(font) => onChange({ ...value, [key]: font })}
          />
        ))}
      </div>
      <div
        className="typography-preview-tabs"
        role="group"
        aria-label="Предпросмотр шрифтов"
      >
        {[
          ["hero", "Главный экран"],
          ["article", "Статья"],
          ["display", "Большой заголовок"],
          ["info", "Информация"],
        ].map(([key, label]) => (
          <Button
            key={key}
            variant="ghost"
            size="sm"
            aria-pressed={preview === key}
            onClick={() => setPreview(key)}
          >
            {label}
          </Button>
        ))}
      </div>
      <div
        className={`typography-sample typography-sample-${preview}`}
        style={typographyStyle(value)}
      >
        {preview === "hero" ? (
          <h3>{hero}</h3>
        ) : preview === "article" ? (
          <>
            <h3>{article?.title || "Заголовок статьи"}</h3>
            <p>
              {article?.description ||
                "Выберите шрифт для чтения. Здесь отображается заголовок и описание доступной статьи."}
            </p>
          </>
        ) : preview === "display" ? (
          <h3>JOURNAL</h3>
        ) : (
          <>
            <h3>About the magazine</h3>
            <p>{info}</p>
          </>
        )}
      </div>
    </section>
  );
}
