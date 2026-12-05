"use client";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { Select } from "@/shared/components/ui";
import {
  defaultTypography,
  fontChoices,
  fontFamilies,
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
  return (
    <section className="typography-settings">
      <h2>Шрифты сайта <HelpPopover title="О типографике">Публикуются вместе с главной страницей. Панель редакции использует Unbounded и Instrument Sans.</HelpPopover></h2>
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
            options={fontChoices.map((font) => ({...font, display: <span style={{fontFamily: fontFamilies[font.value as keyof typeof fontFamilies]}}>{font.label}</span>}))}
            value={value[key]}
            onChange={(font) => onChange({ ...value, [key]: font })}
          />
        ))}
      </div>
      <div className="typography-sample typography-complete" style={typographyStyle(value)}>
        <span className="type-sample-label">Главный экран</span><h3 style={{fontFamily:"var(--journal-font-hero)"}}>{hero}</h3>
        <span className="type-sample-label">Большой заголовок</span><h3 style={{fontFamily:"var(--journal-font-display)"}}>The Spark of Life</h3>
        <span className="type-sample-label">Заголовок статьи</span><h3 style={{fontFamily:"var(--journal-font-heading)"}}>{article?.title || "Beauty, in conversation"}</h3>
        <span className="type-sample-label">Текст статьи</span><p style={{fontFamily:"var(--journal-font-body)"}}>{article?.description || "Истории, идеи и люди, которые помогают увидеть красоту по-новому."}</p>
        <span className="type-sample-label">Информация и навигация</span><p style={{fontFamily:"var(--journal-font-info)"}}>{info}</p>
      </div>
    </section>
  );
}
