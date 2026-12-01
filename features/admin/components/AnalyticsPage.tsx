import { BarChart3 } from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { WorkspaceBar, WorkspaceMetrics, WorkspacePanel } from "./Workspace";
import { getAdminStats, listArticles } from "@/features/articles";
import { ButtonLink, TextLink, Pill } from "@/shared/components/ui";

export async function AnalyticsPage() {
  const [stats, articles] = await Promise.all([
    getAdminStats(),
    listArticles(),
  ]);
  const ranked = articles
    .filter((a) => a.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);
  const tags = new Map<string, number>();
  for (const a of articles)
    for (const tag of new Set(a.tags))
      tags.set(tag, (tags.get(tag) || 0) + a.views);
  const rankedTags = [...tags]
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  return (
    <AdminLayout
      title="Analytics"
      description="Article readership · all time"
      action={
        <ButtonLink href="/admin/advertising?tab=analytics" variant="secondary">
          Campaign analytics
        </ButtonLink>
      }
    >
      <div className="workspace-stack">
        <WorkspaceMetrics
          items={[
            {
              label: "Measured views",
              value: stats.totalViews,
              detail: "Includes repeat visits",
            },
            {
              label: "Articles with views",
              value: articles.filter((a) => a.views > 0).length,
            },
            { label: "Published", value: stats.publishedCount },
            { label: "Drafts", value: stats.draftCount },
          ]}
        />
        <div className="workspace-columns workspace-analytics">
          <WorkspacePanel
            title="Most read articles · top 10"
            action={<Pill dot={false}>All time</Pill>}
          >
            {ranked.length ? (
              <ol className="workspace-ranking">
                {ranked.map((a, index) => (
                  <li key={a.id}>
                    <span className="workspace-rank">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <TextLink href={`/admin/articles/${a.id}/edit`}>
                        {a.title}
                      </TextLink>
                      <WorkspaceBar value={a.views} maximum={ranked[0].views} />
                      <small>{a.category}</small>
                    </div>
                    <strong>
                      {a.views.toLocaleString("en-US")}
                      <small>views</small>
                    </strong>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="workspace-empty">
                <BarChart3 aria-hidden="true" />
                <h3>No measured traffic yet</h3>
                <p>Views appear after readers open published articles.</p>
                <TextLink href="/admin/articles">View articles</TextLink>
              </div>
            )}
            <div className="workspace-panel-footer">
              <TextLink href="/admin/articles?tab=statistics&sort=views">
                All article statistics
              </TextLink>
            </div>
          </WorkspacePanel>
          <WorkspacePanel title="Readership by tag">
            <p className="workspace-note">
              Articles contribute to each tag they carry. Totals overlap.
            </p>
            {rankedTags.length ? (
              <ol className="workspace-tag-ranking">
                {rankedTags.map(([tag, views]) => (
                  <li key={tag}>
                    <div>
                      <span>{tag}</span>
                      <strong>{views.toLocaleString("en-US")}</strong>
                    </div>
                    <WorkspaceBar value={views} maximum={rankedTags[0][1]} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="workspace-note">No tag traffic recorded.</p>
            )}
          </WorkspacePanel>
        </div>
        <details className="workspace-disclosure">
          <summary>How views are counted</summary>
          <p>
            A view is a visible published article activation, including reloads
            and repeat visits. Server renders, prefetches, private previews,
            recognized bots and manual display overrides are excluded. These are
            views, not unique readers.
          </p>
          <p>Daily events are not stored. Date-range trends are unavailable.</p>
        </details>
      </div>
    </AdminLayout>
  );
}
