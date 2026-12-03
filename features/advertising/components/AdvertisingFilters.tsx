"use client";
import {
  History,
  ArrowDownAZ,
  CalendarDays,
  ArrowUpWideNarrow,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button, FormField, Select, TextLink } from "@/shared/components/ui";
import { advertisingUrl, type AdParams } from "../lib/dashboard";
export function AdvertisingFilters({ params }: { params: AdParams }) {
  const [query, setQuery] = useState(params.q || "");
  const [sort, setSort] = useState(params.sort || "updated");
  const [priority, setPriority] = useState(params.priority || "all");
  const input = useRef<HTMLInputElement>(null);
  return (
    <form method="get" noValidate className="ad-filters">
      {Object.entries(params)
        .filter(
          ([key, value]) =>
            value && ["tab", "status", "days", "date"].includes(key),
        )
        .map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
      <FormField id="ad-search" label="Кампания или рекламодатель">
        <div className="ad-search-input">
          <input
            ref={input}
            className="input-control"
            id="ad-search"
            name="q"
            type="search"
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.nativeEvent.isComposing)
                e.preventDefault();
            }}
          />
          {query && (
            <Button
              size="sm"
              variant="text"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              Очистить поиск
            </Button>
          )}
        </div>
      </FormField>
      <Select
        label="Сортировка"
        name="sort"
        value={sort}
        onChange={setSort}
        options={[
          {
            value: "updated",
            icon: <History size={16} aria-hidden="true" />,
            label: "По умолчанию",
          },
          {
            value: "name",
            icon: <ArrowDownAZ size={16} aria-hidden="true" />,
            label: "Название кампании",
          },
          {
            value: "start",
            icon: <CalendarDays size={16} aria-hidden="true" />,
            label: "По дате начала",
          },
          {
            value: "priority",
            icon: <ArrowUpWideNarrow size={16} aria-hidden="true" />,
            label: "По приоритету",
          },
        ]}
      />
      <Select
        label="Приоритет"
        name="priority"
        value={priority}
        onChange={setPriority}
        options={[
          { value: "all", label: "Все приоритеты" },
          { value: "high", label: "Высокий · 70–100" },
          { value: "medium", label: "Средний · 40–69" },
          { value: "low", label: "Низкий · 0–39" },
        ]}
      />
      <div className="article-filter-actions">
        <Button type="submit" variant="secondary">
          Применить
        </Button>
        {(params.q ||
          params.status ||
          (params.priority && params.priority !== "all") ||
          (params.sort && params.sort !== "updated")) && (
          <TextLink
            href={advertisingUrl(params, {
              q: undefined,
              status: undefined,
              priority: undefined,
              sort: undefined,
              page: undefined,
            })}
          >
            Сбросить фильтры
          </TextLink>
        )}
      </div>
    </form>
  );
}
