"use client";
import { useState } from "react";
import { Button, Select, FormField } from "@/shared/components/ui";
export function AdminListFilters({
  q,
  status,
  category,
  sort,
  categories,
  view = "list",
  tab = "articles",
}: {
  q: string;
  status: string;
  category: string;
  sort: string;
  categories: string[];
  view?: string;
  tab?: string;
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
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="view" value={view} />
      <input type="hidden" name="tab" value={tab} />
      <FormField id="admin-article-search" label="Title, author or tag">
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
                location.assign(
                  url.pathname + url.search + "#admin-article-search",
                );
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </FormField>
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
          { value: "author", label: "Author A–Z" },
          { value: "oldest", label: "Oldest edit first" },
          { value: "views", label: "Measured views" },
        ]}
      />
      <Button type="submit" variant="secondary">
        Apply
      </Button>
    </form>
  );
}
