import Link from "next/link";
import { ExternalLink, LayoutGrid, List, Pencil, Plus } from "lucide-react";
import { AdminLayout } from "@/features/admin";
import { AdminListFilters } from "@/features/admin/components/AdminListFilters";
import {
  getAdminArticleList,
  type AdminListParams,
} from "../server/admin-article-list";
import { formatArticleDate } from "../lib/article-dates";
import { getAuthorName } from "@/shared/seo/text";
import {
  ButtonLink,
  EmptyState,
  PillLink,
  TextLink,
} from "@/shared/components/ui";
import { ArticleInlineViews } from "./ArticleInlineViews";
import { ArticleCoverImage } from "./ArticleCoverImage";
import { coverFrameProps } from "../lib/cover-placements";

type ListArticle = Awaited<
  ReturnType<typeof getAdminArticleList>
>["rows"][number];
function Cover({
  article,
  small = false,
}: {
  article: ListArticle;
  small?: boolean;
}) {
  return (
    <div
      {...coverFrameProps("storyCard")}
      className={small ? "article-library-thumb" : "article-library-cover"}
    >
      <ArticleCoverImage
        alt=""
        coverImage={article.coverImage}
        placement="storyCard"
        sizes={
          small
            ? "64px"
            : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        }
        fallback={<span className="article-cover-empty">No cover</span>}
      />
    </div>
  );
}
export async function ArticleAdminListPage({
  params = {},
}: {
  params?: AdminListParams;
}) {
  const list = await getAdminArticleList(params);
  const search = new URLSearchParams();
  for (const key of ["q", "status", "category", "sort", "view", "tab"] as const)
    if (list[key]) search.set(key, list[key]);
  search.set("page", String(list.page));
  const returnTo = `/admin/articles?${search}`;
  const href = (patch: Record<string, string>) => {
    const next = new URLSearchParams(search);
    next.delete("page");
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `/admin/articles?${next}`;
  };
  const editHref = (a: ListArticle) =>
    `/admin/articles/${a.id}/edit?returnTo=${encodeURIComponent(returnTo)}`;
  const statusPill = (a: ListArticle) => (
    <PillLink
      tone={a.status === "published" ? "success" : "warning"}
      size="sm"
      href={`${editHref(a)}#publishing-heading`}
    >
      <span className="bpm-pill-dot" aria-hidden="true" />
      {a.status === "published" ? "Published" : "Draft"}
      <span className="sr-only">: edit status for {a.title}</span>
    </PillLink>
  );
  const views = (a: ListArticle) => <ArticleInlineViews article={a} />;
  return (
    <AdminLayout
      title="Articles"
      context={
        <nav className="article-library-tabs" aria-label="Article workspace">
          <Link
            href={href({ tab: "articles" })}
            aria-current={list.tab === "articles" ? "page" : undefined}
          >
            All articles
          </Link>
          <Link
            href={href({ tab: "statistics", sort: "views" })}
            aria-current={list.tab === "statistics" ? "page" : undefined}
          >
            Statistics
          </Link>
        </nav>
      }
      action={
        <ButtonLink href="/admin/articles/create">
          <Plus size={16} aria-hidden="true" />
          Create article
        </ButtonLink>
      }
    >
      <div className="article-library">
        {list.tab === "articles" ? (
          <div className="article-library-quick">
            <section
              className="article-library-panel"
              aria-labelledby="continue-editing-heading"
            >
              <header>
                <h2 id="continue-editing-heading">Continue editing</h2>
                <TextLink href={href({ status: "draft", q: "", category: "" })}>
                  All drafts
                </TextLink>
              </header>
              {list.drafts.length ? (
                list.drafts.slice(0, 1).map((a) => (
                  <div className="article-library-recent" key={a.id}>
                    <Cover article={a} small />
                    <div>
                      <Link
                        href={editHref(a)}
                        className="article-library-title"
                      >
                        {a.title}
                      </Link>
                      <small>
                        {getAuthorName(a.author) || a.author} ·{" "}
                        {formatArticleDate(a.updatedAt, "short")}
                      </small>
                    </div>
                    <TextLink href={editHref(a)}>Continue</TextLink>
                  </div>
                ))
              ) : (
                <p className="article-library-note">
                  No drafts in progress. Create an article to start writing.
                </p>
              )}
            </section>
            <section
              className="article-library-panel"
              aria-labelledby="last-edited-heading"
            >
              <header>
                <h2 id="last-edited-heading">Last edited</h2>
              </header>
              {list.latest ? (
                <div className="article-library-recent">
                  <Cover article={list.latest} small />
                  <div>
                    <Link
                      className="article-library-title"
                      href={editHref(list.latest)}
                    >
                      {list.latest.title}
                    </Link>
                    <small>
                      {formatArticleDate(list.latest.updatedAt, "short")} ·{" "}
                      {list.latest.status === "published"
                        ? "Published"
                        : "Draft"}
                    </small>
                  </div>
                </div>
              ) : (
                <p className="article-library-note">
                  Your saved articles will appear here.
                </p>
              )}
            </section>
          </div>
        ) : (
          <div className="article-library-metrics">
            <div>
              <span>Measured views</span>
              <strong>{list.counts.views.toLocaleString("en-US")}</strong>
              <small>Visible article activations, not unique readers.</small>
            </div>
            <div>
              <span>Published</span>
              <strong>{list.counts.published.toLocaleString("en-US")}</strong>
              <small>Published articles matching search and category.</small>
            </div>
            <div>
              <span>Manual display</span>
              <strong>{list.counts.manual.toLocaleString("en-US")}</strong>
              <small>Articles with a manually set public view count.</small>
            </div>
          </div>
        )}
        <div className="article-library-tools">
          <nav className="article-library-statuses" aria-label="Article status">
            {(
              [
                ["", "All articles", list.counts.all, "neutral"],
                ["draft", "Drafts", list.counts.draft, "warning"],
                ["published", "Published", list.counts.published, "success"],
              ] as const
            ).map(([status, label, count, tone]) => (
              <PillLink
                key={status}
                tone={tone}
                size="sm"
                href={href({ status })}
                aria-current={list.status === status ? "page" : undefined}
              >
                {label} <span>{count}</span>
              </PillLink>
            ))}
          </nav>
          {list.tab === "articles" && (
            <nav className="article-library-view" aria-label="Article display">
              <ButtonLink
                href={href({ view: "list" })}
                variant="tertiary"
                size="sm"
                aria-current={list.view === "list" ? "page" : undefined}
              >
                <List size={16} aria-hidden="true" />
                List
              </ButtonLink>
              <ButtonLink
                href={href({ view: "grid" })}
                variant="tertiary"
                size="sm"
                aria-current={list.view === "grid" ? "page" : undefined}
              >
                <LayoutGrid size={16} aria-hidden="true" />
                Grid
              </ButtonLink>
            </nav>
          )}
        </div>
        <AdminListFilters key={search.toString()} {...list} />
        <div className="article-library-results">
          <p role="status">
            {list.total
              ? `${(list.page - 1) * 20 + 1}–${Math.min(list.page * 20, list.total)} of ${list.total} articles`
              : "No matching articles"}
          </p>
          <TextLink
            href={href({ q: "", category: "", status: "", sort: "updated" })}
          >
            Reset filters
          </TextLink>
        </div>
        {!list.rows.length ? (
          <EmptyState
            title="No matching stories"
            description="Clear the filters or try another title, author or tag."
            action={
              <ButtonLink href="/admin/articles" variant="secondary">
                Reset filters
              </ButtonLink>
            }
          />
        ) : list.view === "grid" && list.tab === "articles" ? (
          <div className="article-library-grid">
            {list.rows.map((a) => (
              <article className="article-library-card" key={a.id}>
                <Link href={editHref(a)} tabIndex={-1} aria-hidden="true">
                  <Cover article={a} />
                </Link>
                <div className="article-library-card-body">
                  <div className="article-library-card-meta">
                    <span>{a.category}</span>
                    {statusPill(a)}
                  </div>
                  <h2>
                    <Link href={editHref(a)}>{a.title}</Link>
                  </h2>
                  <p>{getAuthorName(a.author) || a.author}</p>
                  <small>
                    Edited {formatArticleDate(a.updatedAt, "short")} UTC
                  </small>
                  <div className="article-library-card-meta">
                    {views(a)}
                    {a.status === "published" && (
                      <TextLink href={`/articles/${a.slug}`}>
                        View live
                      </TextLink>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="admin-article-table article-library-table">
            <table>
              <caption className="sr-only">
                Articles with publication status, last edit date and measured
                views
              </caption>
              <thead>
                <tr>
                  <th scope="col">Title / author</th>
                  <th scope="col">Category</th>
                  <th scope="col">Status</th>
                  <th scope="col">Edited (UTC)</th>
                  <th scope="col">Measured / displayed views</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="article-library-story">
                        <Cover article={a} small />
                        <div>
                          <Link
                            className="article-library-title"
                            href={editHref(a)}
                          >
                            {a.title}
                          </Link>
                          <small>{getAuthorName(a.author) || a.author}</small>
                        </div>
                      </div>
                    </td>
                    <td data-label="Category">{a.category}</td>
                    <td data-label="Status">{statusPill(a)}</td>
                    <td data-label="Edited">
                      {formatArticleDate(a.updatedAt, "short")}
                    </td>
                    <td data-label="Views">{views(a)}</td>
                    <td>
                      <div className="article-library-actions">
                        <ButtonLink
                          href={editHref(a)}
                          variant="text"
                          size="icon"
                          aria-label={`Edit ${a.title}`}
                          title="Edit article"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </ButtonLink>
                        {a.status === "published" && (
                          <ButtonLink
                            href={`/articles/${a.slug}`}
                            variant="text"
                            size="icon"
                            aria-label={`View live: ${a.title}`}
                            title="View live"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink size={16} aria-hidden="true" />
                          </ButtonLink>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <nav
          className="article-library-pagination"
          aria-label="Article pagination"
        >
          <span>
            Page {list.page} of {list.pages}
          </span>
          <div>
            {list.page > 1 && (
              <ButtonLink
                variant="secondary"
                size="sm"
                href={href({ page: String(list.page - 1) })}
              >
                Previous
              </ButtonLink>
            )}
            {list.page < list.pages && (
              <ButtonLink
                variant="secondary"
                size="sm"
                href={href({ page: String(list.page + 1) })}
              >
                Next
              </ButtonLink>
            )}
          </div>
        </nav>
        <p className="article-library-note">
          Measured views count visible article activations. Display settings
          change the public counter without changing measurements.
        </p>
      </div>
    </AdminLayout>
  );
}
