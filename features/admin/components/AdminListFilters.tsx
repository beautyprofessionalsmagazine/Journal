"use client";
import { useState } from "react";
import { Button, Select, FormField, TextLink } from "@/shared/components/ui";
export function AdminListFilters({
  q,
  status,
  category,
  sort,
  categories,
  view = "list",
  tab = "articles",
  date = "updated",
}: {
  q: string;
  status: string;
  category: string;
  sort: string;
  categories: string[];
  view?: string;
  tab?: string;
  date?: string;
}) {
  const [query, setQuery] = useState(q);
  const [categoryValue, setCategory] = useState(category),
    [sortValue, setSort] = useState(sort);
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
      <Select
        label="Категория"
        name="category"
        value={categoryValue}
        onChange={setCategory}
        options={[
          { value: "", label: "Все категории" },
          ...categories.map((c) => ({ value: c, label: c })),
        ]}
      />
      <Select
        label="Сортировать"
        name="sort"
        value={sortValue}
        onChange={setSort}
        options={[
          { value: "updated", label: "Последние изменения" },
          { value: "published", label: "Дата публикации" },
          { value: "title", label: "По заголовку" },
          { value: "author", label: "По автору" },
          { value: "oldest", label: "Давно изменённые" },
          { value: "views", label: "Измеренные просмотры" },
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
