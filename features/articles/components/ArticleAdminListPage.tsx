import Link from "next/link";
import { AdminLayout } from "@/features/admin";
import { AdminListFilters } from "@/features/admin/components/AdminListFilters";
import {
  getAdminArticleList,
  type AdminListParams,
} from "../server/admin-article-list";
import { formatArticleDate } from "../lib/article-dates";
import { getAuthorName } from "@/shared/seo/text";
import { ButtonLink, EmptyState } from "@/shared/components/ui";
export async function ArticleAdminListPage({
  params = {},
}: {
  params?: AdminListParams;
}) {
  const list = await getAdminArticleList(params);
  const search = new URLSearchParams();
  for (const key of ["q", "status", "category", "sort"] as const)
    if (list[key]) search.set(key, list[key]);
  search.set("page", String(list.page));
  const returnTo = `/admin/articles?${search}`;
  const href = (page: number) => {
    const next = new URLSearchParams(search);
    next.set("page", String(page));
    return `/admin/articles?${next}`;
  };
  return (
    <AdminLayout
      title="Articles"
      description="Find a story, review its publication status, or continue editing."
      action={
        <ButtonLink href="/admin/articles/create">Create article</ButtonLink>
      }
    >
      <AdminListFilters
        key={search.toString()}
        q={list.q}
        status={list.status}
        category={list.category}
        sort={list.sort}
        categories={list.categories}
      />
      <p className="my-4 text-sm" role="status">
        {list.total
          ? `${(list.page - 1) * 20 + 1}–${Math.min(list.page * 20, list.total)} of ${list.total} articles`
          : "No matching articles"}
      </p>
      {list.rows.length ? (
        <div className="admin-article-table">
          <table>
            <thead>
              <tr>
                <th>Title / author</th>
                <th>Category</th>
                <th>Status</th>
                <th>Edited (UTC)</th>
                <th>Measured views</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link
                      className="font-medium underline-offset-4 hover:underline"
                      href={`/admin/articles/${a.id}/edit?returnTo=${encodeURIComponent(returnTo)}`}
                    >
                      {a.title}
                    </Link>
                    <small className="block mt-1 text-[var(--text-muted)]">
                      {getAuthorName(a.author) || a.author}
                    </small>
                  </td>
                  <td data-label="Category">{a.category}</td>
                  <td data-label="Status">{a.status}</td>
                  <td data-label="Edited">
                    {formatArticleDate(a.updatedAt, "short")}
                  </td>
                  <td data-label="Measured views">
                    {a.views.toLocaleString("en-US")}
                  </td>
                  <td>
                    <Link
                      className="underline"
                      href={`/admin/articles/${a.id}/edit?returnTo=${encodeURIComponent(returnTo)}`}
                    >
                      Edit
                    </Link>
                    {a.status === "published" && (
                      <>
                        {" "}
                        ·{" "}
                        <Link
                          className="underline"
                          href={`/articles/${a.slug}`}
                        >
                          View live
                        </Link>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No matching stories"
          description="Clear the filters or try another title or author."
          action={
            <ButtonLink href="/admin/articles" variant="secondary">
              Reset filters
            </ButtonLink>
          }
        />
      )}
      <nav
        className="my-6 flex flex-wrap items-center gap-4"
        aria-label="Article pagination"
      >
        {list.page > 1 && (
          <ButtonLink variant="secondary" href={href(list.page - 1)}>
            Previous
          </ButtonLink>
        )}
        <span>
          Page {list.page} of {list.pages}
        </span>
        {list.page < list.pages && (
          <ButtonLink variant="secondary" href={href(list.page + 1)}>
            Next
          </ButtonLink>
        )}
      </nav>
      <p className="text-xs text-[var(--text-muted)]">
        Measured views count visible article activations. Manual display
        settings are available in each article’s advanced settings.
      </p>
    </AdminLayout>
  );
}
