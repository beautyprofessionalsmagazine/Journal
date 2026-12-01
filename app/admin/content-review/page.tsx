import { FileCheck2 } from "lucide-react";
import { AdminLayout } from "@/features/admin";
import {
  WorkspaceBar,
  WorkspaceMetrics,
  WorkspacePanel,
} from "@/features/admin/components/Workspace";
import { listArticles } from "@/features/articles/server/article-queries";
import { reviewArticle } from "@/features/articles/lib/content-qa";
import { ButtonLink, Pill } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function ContentReviewPage() {
  const articles = await listArticles();
  const rows = articles
    .map((article) => ({ article, findings: reviewArticle(article) }))
    .filter((row) => row.findings.length);
  const findings = rows.flatMap((row) => row.findings);
  const categories = [...new Set(articles.map((a) => a.category))]
    .map((category) => ({
      category,
      count: articles.filter((a) => a.category === category).length,
    }))
    .sort((a, b) => b.count - a.count);
  return (
    <AdminLayout
      title="Content review"
      description="Review findings before making editorial changes."
      action={
        <ButtonLink href="/admin/articles" variant="secondary">
          Article library
        </ButtonLink>
      }
    >
      <div className="workspace-stack">
        <WorkspaceMetrics
          items={[
            { label: "Articles to review", value: rows.length },
            {
              label: "Image checks",
              value: findings.filter(
                (f) => f.kind.includes("Image") || f.kind.includes("image"),
              ).length,
            },
            {
              label: "Link checks",
              value: findings.filter((f) => f.kind === "Link destination")
                .length,
            },
            {
              label: "Byline checks",
              value: findings.filter((f) => f.path === "author").length,
            },
          ]}
        />
        <div className="workspace-columns workspace-analytics">
          <WorkspacePanel
            title="Review queue"
            action={
              <Pill tone={rows.length ? "warning" : "success"}>
                {rows.length ? `${findings.length} findings` : "Clear"}
              </Pill>
            }
          >
            {rows.length ? (
              rows.map(({ article, findings }) => (
                <details key={article.id} className="workspace-review">
                  <summary>
                    <span>
                      <strong>{article.title}</strong>
                      <small>
                        {[
                          ...new Set(
                            findings.map((f) =>
                              f.path === "author"
                                ? "Byline"
                                : f.kind === "Link destination"
                                  ? "Links"
                                  : "Images",
                            ),
                          ),
                        ].join(" · ")}
                      </small>
                    </span>
                    <Pill tone="warning" dot={false}>
                      {findings.length}
                    </Pill>
                  </summary>
                  <div className="workspace-review-body">
                    <ButtonLink
                      size="sm"
                      variant="secondary"
                      href={`/admin/articles/${article.id}/edit`}
                    >
                      Review in editor
                    </ButtonLink>
                    {findings.map((f, i) => (
                      <section className="workspace-finding" key={i}>
                        <h3>{f.kind}</h3>
                        <dl>
                          <div>
                            <dt>Original</dt>
                            <dd>{f.original || "Empty"}</dd>
                          </div>
                          <div>
                            <dt>Review suggestion</dt>
                            <dd>{f.proposal}</dd>
                          </div>
                        </dl>
                        <details>
                          <summary>Field location</summary>
                          <code>{f.path}</code>
                        </details>
                      </section>
                    ))}
                  </div>
                </details>
              ))
            ) : (
              <div className="workspace-empty">
                <FileCheck2 aria-hidden="true" />
                <h3>No automated findings</h3>
                <p>Articles remain available for editorial review.</p>
              </div>
            )}
          </WorkspacePanel>
          <WorkspacePanel title="Topic coverage">
            <p className="workspace-note">
              Current categories · article counts
            </p>
            <ol className="workspace-tag-ranking">
              {categories.map(({ category, count }) => (
                <li key={category}>
                  <div>
                    <span>{category}</span>
                    <strong>{count}</strong>
                  </div>
                  <WorkspaceBar
                    value={count}
                    maximum={categories[0]?.count || 0}
                  />
                </li>
              ))}
            </ol>
          </WorkspacePanel>
        </div>
        <details className="workspace-disclosure">
          <summary>Editorial review rules</summary>
          <p>
            This report is read-only. Approve corrections in the article editor.
            Byline suggestions remove only the verified publication suffix; they
            never infer an author. Publication ISSN stays in publication
            configuration.
          </p>
          <p>
            Category assignments, title casing and image descriptions require
            editorial approval. Retain current category URLs; use reviewed tags
            to evaluate new topics before any category migration.
          </p>
        </details>
      </div>
    </AdminLayout>
  );
}
