import { AdminLayout } from "./AdminLayout";
import { AdminDashboardRow } from "./AdminDashboardRow";
import { getAdminStats } from "@/features/articles";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, TextLink } from "@/shared/components/ui";
export async function OverviewPage() {
  const [stats, layout, editions] = await Promise.all([
    getAdminStats(),
    getLayoutEditorState(),
    getLookbookArchive(),
  ]);
  return (
    <AdminLayout
      title="Overview"
      description="Continue editing and check what is ready to publish."
      action={
        <ButtonLink href="/admin/articles/create">Create article</ButtonLink>
      }
    >
      <div className="admin-dashboard">
        <dl className="grid gap-5 border-y py-5 sm:grid-cols-3">
          {[
            ["Published stories", stats.publishedCount],
            ["Draft stories", stats.draftCount],
            ["Measured views · all time", stats.totalViews],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-[var(--text-muted)]">{label}</dt>
              <dd className="mt-2 text-2xl font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="grid gap-8 py-7 md:grid-cols-2">
          <div>
            <h2 className="mb-4 text-xl">Continue editing</h2>
            {stats.recentArticles.map((a) => (
              <AdminDashboardRow
                key={a.id}
                href={`/admin/articles/${a.id}/edit`}
              >
                {a.title}
                <small>
                  {a.status} · {a.category}
                </small>
              </AdminDashboardRow>
            ))}
            {!stats.recentArticles.length && (
              <p>No stories yet. Create your first draft.</p>
            )}
          </div>
          <div className="space-y-5">
            <h2 className="text-xl">Publication checks</h2>
            <p>
              <TextLink href="/admin/articles?status=draft">
                Review {stats.draftCount} drafts →
              </TextLink>
            </p>
            <p>
              <TextLink href="/admin/site-layout">Homepage layout →</TextLink>
              <br />
              {!layout.schemaReady
                ? "Setup required: layout storage is not installed."
                : layout.state.publishedAt
                  ? "Published layout is available; review saved draft changes."
                  : "Default layout is live; no custom revision published."}
            </p>
            <p>
              <TextLink href="/admin/lookbook">Magazine editions →</TextLink>
              <br />
              {editions.status === "unavailable"
                ? "Edition storage unavailable."
                : `${editions.lookbooks.length} published editions · ${editions.lookbooks.filter((i) => !i.coverUrl).length} static covers to prepare`}
            </p>
            <p>
              <TextLink href="/admin/content-review">
                Review links, bylines and image alternatives →
              </TextLink>
            </p>
            <p>
              <TextLink href="/admin/advertising">
                Advertising campaigns and schedule →
              </TextLink>
            </p>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
