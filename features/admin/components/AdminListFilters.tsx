"use client";
import { categoryColor } from "@/features/categories/lib/category-colors";
import { CategoryFilter } from "@/features/categories/components/CategoryFilter";
import type { CategorySettingsValue } from "@/features/categories/types/category-settings";
import {
  ArrowDownAZ,
  CalendarDays,
  Clock3,
  History,
  UserRound,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { Button, Select, FormField, TextLink } from "@/shared/components/ui";
export function AdminListFilters({
  q,
  status,
  category,
  sort,
  categorySettings,
  categories,
  subcategory = "",
  view = "list",
  tab = "articles",
  date = "updated",
}: {
  q: string;
  status: string;
  category: string;
  sort: string;
  categories: string[];
  categorySettings: CategorySettingsValue[];
  subcategory?: string;
  view?: string;
  tab?: string;
  date?: string;
}) {
  const [query, setQuery] = useState(q);
  const [categoryValue, setCategory] = useState(category);
  const [subValue, setSub] = useState(subcategory);
  const [sortValue, setSort] = useState(sort);
  return (
    <form
      noValidate
      method="get"
      className="article-library-filters"
      role="search"
    >
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="view" value={view} />
      <input type="hidden" name="tab" value={tab} />
      <FormField id="admin-article-search" label="Заголовок, автор или тег">
        <div className="flex">
          <input
            className="input-control"
            id="admin-article-search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
          />
          {query && (
            <Button
              variant="text"
              aria-label="Очистить поиск статей"
              onClick={() => {
                setQuery("");
                const url = new URL(location.href);
                url.searchParams.delete("q");
                url.searchParams.delete("page");
                location.assign(
                  url.pathname + url.search + "#admin-article-search",
                );
              }}
            >
              Очистить
            </Button>
          )}
        </div>
      </FormField>
      <CategoryFilter
        categories={[
          ...categorySettings,
          ...categories
            .filter((name) => !categorySettings.some((c) => c.name === name))
            .map((name) => ({
              name,
              color: categoryColor(name),
              subcategories: [],
              subcategoryColors: {},
            })),
        ]}
        value={categoryValue}
        subcategory={subValue}
        onChange={(category, subcategory) => {
          setCategory(category);
          setSub(subcategory);
        }}
      />
      <Select
        label="Сортировать"
        name="sort"
        value={sortValue}
        onChange={setSort}
        options={[
          {
            value: "updated",
            icon: <History size={16} aria-hidden="true" />,
            label: "Последние изменения",
          },
          {
            value: "published",
            icon: <CalendarDays size={16} aria-hidden="true" />,
            label: "Дата публикации",
          },
          {
            value: "title",
            icon: <ArrowDownAZ size={16} aria-hidden="true" />,
            label: "По заголовку",
          },
          {
            value: "author",
            icon: <UserRound size={16} aria-hidden="true" />,
            label: "По автору",
          },
          {
            value: "oldest",
            icon: <Clock3 size={16} aria-hidden="true" />,
            label: "Давно изменённые",
          },
          {
            value: "views",
            icon: <TrendingUp size={16} aria-hidden="true" />,
            label: "Измеренные просмотры",
          },
        ]}
      />
      <div className="article-filter-actions">
        <Button type="submit" variant="secondary">
          Применить
        </Button>
        {(q || category || status || sort !== "updated") && (
          <TextLink
            href={`/admin/articles?${new URLSearchParams({ view, tab, date })}`}
          >
            Сбросить фильтры
          </TextLink>
        )}
      </div>
    </form>
  );
}
