"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Select } from "@/shared/components/ui";
export function ArticleTagsInput({
  value,
  onChange,
  options,
  excluded = [],
}: {
  value: string;
  onChange: (value: string) => void;
  options: { name: string; count: number }[];
  excluded?: string[];
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const tags = [
    ...new Set(
      value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
  function add(name: string) {
    const next = name.trim();
    if (!next || next.includes(",")) return;
    onChange([...new Set([...tags, next])].join(", "));
    setDraft("");
    setAdding(false);
  }
  return (
    <div className="article-tags-input">
      <input type="hidden" name="tags" value={value} />
      <Select
        id="article-tags"
        ariaLabel="Теги"
        placeholder="Выберите тег"
        value=""
        options={[
          {
            value: "__new",
            label: "Добавить новый тег",
            icon: <Plus size={14} />,
          },
          ...options
            .filter((t) => !tags.includes(t.name) && !excluded.includes(t.name))
            .map((t) => ({
              value: t.name,
              label: t.name,
              description: `${t.count} статей`,
              icon: <span className="tag-option-pill">#</span>,
            })),
        ]}
        onChange={(name) => {
          if (name === "__new") setAdding(true);
          else add(name);
        }}
      />
      {adding && (
        <div className="article-tag-create">
          <input
            className="input-control"
            aria-label="Новый тег"
            autoFocus
            value={draft}
            maxLength={60}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(draft);
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setAdding(false);
              }
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={!draft.trim() || draft.includes(",")}
            onClick={() => add(draft)}
          >
            Добавить
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Отменить новый тег"
            onClick={() => setAdding(false)}
          >
            <X size={14} />
          </Button>
        </div>
      )}
      <div className="article-tag-pills">
        {tags
          .filter((t) => !excluded.includes(t))
          .map((tag) => (
            <Button
              key={tag}
              variant="pill"
              size="sm"
              aria-label={`Удалить тег ${tag}`}
              onClick={() => onChange(tags.filter((t) => t !== tag).join(", "))}
            >
              {tag}
              <X size={12} aria-hidden="true" />
            </Button>
          ))}
      </div>
    </div>
  );
}
