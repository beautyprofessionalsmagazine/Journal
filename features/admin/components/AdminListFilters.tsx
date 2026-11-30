"use client";
import { useState } from "react";
import { Button, Select, FormField } from "@/shared/components/ui";
export function AdminListFilters({
  q,
  status,
  category,
  sort,
  categories,
}: {
  q: string;
  status: string;
  category: string;
  sort: string;
  categories: string[];
}) {
  const [query, setQuery] = useState(q);
  const [statusValue, setStatus] = useState(status),
    [categoryValue, setCategory] = useState(category),
    [sortValue, setSort] = useState(sort);
  return (
    <form noValidate method="get" className="admin-list-filters" role="search">
      <FormField id="admin-article-search" label="Title or author">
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
              aria-label="Clear article search"
              onClick={() => {
                setQuery("");
                const url = new URL(location.href);
                url.searchParams.delete("q");
                url.searchParams.delete("page");
                location.assign(url.pathname + url.search);
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </FormField>
      <Select
        label="Status"
        name="status"
        value={statusValue}
        onChange={setStatus}
        options={[
          { value: "", label: "All statuses" },
          { value: "draft", label: "Draft" },
          { value: "published", label: "Published" },
        ]}
      />
      <Select
        label="Category"
        name="category"
        value={categoryValue}
        onChange={setCategory}
        options={[
          { value: "", label: "All categories" },
          ...categories.map((c) => ({ value: c, label: c })),
        ]}
      />
      <Select
        label="Sort by"
        name="sort"
        value={sortValue}
        onChange={setSort}
        options={[
          { value: "updated", label: "Recently edited" },
          { value: "published", label: "Publication date" },
          { value: "title", label: "Title A–Z" },
        ]}
      />
      <Button type="submit">Apply</Button>
    </form>
  );
}
