"use client";

import { Clock, GraphUp } from "iconoir-react";
import { Filter, RotateCcw, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { Button, Select } from "@/shared/components/ui";

type ArticleFiltersProps = {
  categories: string[];
  tags: string[];
  query: string;
  category: string;
  tag: string;
  sort: string;
  resultCount: number;
  categoryLocked?: boolean;
};

export function ArticleFilters({
  categories,
  tags,
  query,
  category,
  tag,
  sort,
  resultCount,
  categoryLocked = false,
}: ArticleFiltersProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(query);
  const activeCount =
    Number(Boolean(query)) +
    Number(!categoryLocked && category !== "all") +
    Number(tag !== "all") +
    Number(sort !== "latest");

  function navigateWithUpdates(updates: Record<string, string | null>) {
    const nextSearchParams = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([name, value]) => {
      const isDefaultValue =
        !value || value === "all" || (name === "sort" && value === "latest");

      if (isDefaultValue) {
        nextSearchParams.delete(name);
      } else {
        nextSearchParams.set(name, value);
      }
    });

    const queryString = nextSearchParams.toString();
    const destination = queryString ? `${pathname}?${queryString}` : pathname;

    startTransition(() => {
      router.replace(destination, { scroll: false });
    });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithUpdates({ q: searchDraft.trim() });
  }

  function resetFilters() {
    setSearchDraft("");
    navigateWithUpdates({
      q: null,
      category: null,
      tag: null,
      sort: null,
    });
  }

  return (
    <section
      aria-busy={isPending}
      aria-label="Article filters"
      className="border-y border-black"
    >
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
        <Button
          aria-controls="article-filter-controls"
          aria-expanded={isOpen}
          aria-pressed={isOpen}
          className="lg:hidden"
          onClick={() => setIsOpen((current) => !current)}
          variant="pill"
        >
          {isOpen ? (
            <X aria-hidden="true" size={17} />
          ) : (
            <Filter aria-hidden="true" size={17} />
          )}
          {isOpen ? "Close filters" : "Article filters"}
          {activeCount > 0 ? (
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-black text-[0.65rem] text-white">
              {activeCount}
            </span>
          ) : null}
        </Button>

        <p className="[font-family:var(--font-editorial-body-sans)] text-sm italic text-[var(--text-muted)]">
          {isPending
            ? "Updating…"
            : `${resultCount} ${resultCount === 1 ? "article" : "articles"}`}
        </p>

        {activeCount > 0 ? (
          <Button className="px-0" onClick={resetFilters} variant="text">
            <RotateCcw aria-hidden="true" size={15} />
            Reset filters
          </Button>
        ) : (
          <span className="hidden lg:block" />
        )}
      </div>

      {query && (
        <p className="flex items-center gap-3 pb-3 text-sm lg:hidden">
          <span className="min-w-0 break-words">
            Search: <strong>{query}</strong>
          </span>
          <Button
            size="sm"
            variant="text"
            aria-label="Clear search"
            onClick={() => {
              setSearchDraft("");
              navigateWithUpdates({ q: null });
            }}
          >
            Clear <X size={14} aria-hidden="true" />
          </Button>
        </p>
      )}
      <div
        className={`transition-[opacity,transform] duration-200 lg:grid lg:translate-y-0 lg:grid-rows-[1fr] lg:opacity-100 ${
          isOpen
            ? "grid translate-y-0 grid-rows-[1fr] opacity-100"
            : "hidden -translate-y-1 grid-rows-[0fr] opacity-0 lg:grid"
        }`}
        id="article-filter-controls"
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`grid gap-4 border-t border-black/15 py-5 transition-opacity lg:grid-cols-[minmax(15rem,1.2fr)_repeat(3,minmax(9rem,0.55fr))] lg:items-end ${
              isPending ? "opacity-55" : "opacity-100"
            }`}
          >
            <form noValidate className="min-w-0" onSubmit={submitSearch}>
              <label className="bpm-field-label block" htmlFor="article-search">
                Search
              </label>
              <div className="mt-2 flex items-center gap-2">
                <input
                  className="input-control min-w-0"
                  id="article-search"
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Title, author or topic"
                  type="search"
                  value={searchDraft}
                />
                <Button
                  aria-label="Search articles"
                  className="size-12 min-h-12"
                  isLoading={isPending}
                  loadingLabel=""
                  size="icon"
                  type="submit"
                >
                  <Search aria-hidden="true" size={18} />
                </Button>
              </div>
            </form>

            <Select
              disabled={categoryLocked}
              label="Category"
              onChange={(value) => navigateWithUpdates({ category: value })}
              options={[
                { label: "All categories", value: "all" },
                ...categories.map((item) => ({
                  label: item,
                  value: item,
                })),
              ]}
              value={category}
            />
            <Select
              label="Tag"
              onChange={(value) => navigateWithUpdates({ tag: value })}
              options={[
                { label: "All tags", value: "all" },
                ...tags.map((item) => ({
                  label: item,
                  value: item,
                })),
              ]}
              value={tag}
            />
            <Select
              label="Sort by"
              onChange={(value) => navigateWithUpdates({ sort: value })}
              options={[
                {
                  label: "Latest",
                  value: "latest",
                  icon: <Clock width={16} height={16} aria-hidden="true" />,
                },
                {
                  label: "Most read",
                  value: "popular",
                  icon: <GraphUp width={16} height={16} aria-hidden="true" />,
                },
              ]}
              value={sort}
            />

            {activeCount > 0 ? (
              <Button
                className="lg:hidden"
                onClick={resetFilters}
                variant="secondary"
              >
                <RotateCcw aria-hidden="true" size={15} />
                Reset all filters
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
