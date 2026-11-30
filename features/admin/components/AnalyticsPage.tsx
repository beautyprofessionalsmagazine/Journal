import Link from "next/link";
import { AdminLayout } from "./AdminLayout";
import { getAdminStats, listArticles } from "@/features/articles";
export async function AnalyticsPage() {
  const [stats, articles] = await Promise.all([
    getAdminStats(),
    listArticles(),
  ]);
  const ranked = articles
    .filter((a) => a.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 20);
  const tags = new Map<string, number>();
  for (const a of articles)
    for (const tag of new Set(a.tags))
      tags.set(tag, (tags.get(tag) || 0) + a.views);
  return (
    <AdminLayout
      title="Analytics"
      description="Measured article activity. Reporting period: all time since measurement began."
    >
      <section className="border-y py-5">
        <h2 className="text-xl">Article traffic</h2>
        <p className="my-3 text-3xl">
          {stats.totalViews.toLocaleString("en-US")} measured views
        </p>
        <p className="max-w-[75ch] text-sm leading-6">
          A view is a visible published article activation, including reloads
          and repeat visits. Server renders, prefetches, private previews and
          recognized bots are excluded. This is an internal count, not unique
          readers. Manual display overrides are excluded.
        </p>
        <p className="mt-3 text-sm">
          Historical daily events are not stored, so date-range trends are
          unavailable. No trend is inferred from the current total.
        </p>
      </section>
      <section className="py-6">
        <h2 className="mb-4 text-xl">Article ranking · measured views</h2>
        {ranked.length ? (
          <ol>
            {ranked.map((a) => (
              <li
                className="flex justify-between gap-5 border-t py-3"
                key={a.id}
              >
                <Link
                  className="underline"
                  href={`/admin/articles/${a.id}/edit`}
                >
                  {a.title}
                </Link>
                <span>{a.views}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>No measured traffic yet.</p>
        )}
      </section>
      <section className="py-6">
        <h2 className="mb-4 text-xl">Tags · article views</h2>
        <p className="mb-4 text-sm">
          A story contributes to every tag it carries; tag totals are not
          additive.
        </p>
        {[...tags]
          .filter(([, v]) => v > 0)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([tag, views]) => (
            <p key={tag}>
              {tag}: {views}
            </p>
          ))}
      </section>
      <section className="border-t py-6">
        <h2 className="text-xl">Content inventory</h2>
        <p>
          {stats.publishedCount} published stories · {stats.draftCount} drafts.
          These are content counts, separate from traffic.
        </p>
        <Link className="mt-3 inline-block underline" href="/admin/advertising">
          Campaign measurement and reporting →
        </Link>
      </section>
    </AdminLayout>
  );
}
