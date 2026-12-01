import {
  BookOpen,
  FileCheck2,
  LayoutTemplate,
  Megaphone,
  Plus,
} from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { AdminDashboardRow } from "./AdminDashboardRow";
import { WorkspaceMetrics, WorkspacePanel } from "./Workspace";
import { getAdminStats } from "@/features/articles";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, TextLink, Pill } from "@/shared/components/ui";
export async function OverviewPage() {
  const [stats, layout, editions] = await Promise.all([
    getAdminStats(),
    getLayoutEditorState(),
    getLookbookArchive(),
  ]);
  const missingCovers = editions.lookbooks.filter((i) => !i.coverUrl).length;
  return (
    <AdminLayout
      title="Overview"
      description="Your publication at a glance."
      action={
        <ButtonLink href="/admin/articles/create">
          <Plus size={16} aria-hidden="true" />
          Create article
        </ButtonLink>
      }
    >
      <div className="admin-dashboard workspace-stack">
        <WorkspaceMetrics
          items={[
            { label: "Published articles", value: stats.publishedCount },
            { label: "Drafts", value: stats.draftCount },
            {
              label: "Measured views",
              value: stats.totalViews,
              detail: "All time",
            },
            {
              label: "Magazine editions",
              value:
                editions.status === "unavailable"
                  ? "—"
                  : editions.lookbooks.length,
            },
          ]}
        />
        <div className="workspace-columns">
          <WorkspacePanel
            title="Continue editing"
            action={<TextLink href="/admin/articles">All articles</TextLink>}
          >
            <div className="workspace-recent">
              {stats.recentArticles.map((a) => (
                <AdminDashboardRow
                  key={a.id}
                  href={`/admin/articles/${a.id}/edit`}
                >
                  <span className="workspace-story-copy">
                    {a.title}
                    <small>
                      {a.category} · {a.author}
                    </small>
                  </span>
                  <Pill tone={a.status === "published" ? "success" : "warning"}>
                    {a.status === "published" ? "Published" : "Draft"}
                  </Pill>
                </AdminDashboardRow>
              ))}
            </div>
            {!stats.recentArticles.length && (
              <div className="workspace-empty">
                <FileCheck2 aria-hidden="true" />
                <h3>Start your first story</h3>
                <TextLink href="/admin/articles/create">
                  Create a draft
                </TextLink>
              </div>
            )}
          </WorkspacePanel>
          <WorkspacePanel title="Publication checks">
            <div className="workspace-checks">
              <div>
                <LayoutTemplate aria-hidden="true" />
                <div>
                  <TextLink href="/admin/site-layout">Homepage layout</TextLink>
                  <p>
                    {!layout.schemaReady
                      ? "Storage setup required"
                      : layout.state.publishedAt
                        ? "Custom layout published"
                        : "Default composition live"}
                  </p>
                </div>
                <Pill tone={!layout.schemaReady ? "warning" : "success"}>
                  {!layout.schemaReady ? "Setup" : "Live"}
                </Pill>
              </div>
              <div>
                <BookOpen aria-hidden="true" />
                <div>
                  <TextLink href="/admin/lookbook">Magazine editions</TextLink>
                  <p>
                    {editions.status === "unavailable"
                      ? "Edition storage unavailable"
                      : missingCovers
                        ? `${missingCovers} covers to prepare`
                        : `${editions.lookbooks.length} editions in archive`}
                  </p>
                </div>
                <Pill
                  tone={
                    editions.status === "unavailable" || missingCovers
                      ? "warning"
                      : "neutral"
                  }
                >
                  {editions.status === "unavailable" || missingCovers
                    ? "Review"
                    : "Ready"}
                </Pill>
              </div>
              <div>
                <FileCheck2 aria-hidden="true" />
                <div>
                  <TextLink href="/admin/content-review">
                    Content review
                  </TextLink>
                  <p>Bylines, links & image descriptions</p>
                </div>
              </div>
              <div>
                <Megaphone aria-hidden="true" />
                <div>
                  <TextLink href="/admin/advertising">Advertising</TextLink>
                  <p>Campaigns & placements</p>
                </div>
              </div>
            </div>
          </WorkspacePanel>
        </div>
      </div>
    </AdminLayout>
  );
}
