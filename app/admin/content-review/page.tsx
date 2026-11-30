import Link from "next/link";
import { AdminLayout } from "@/features/admin";
import { listArticles } from "@/features/articles/server/article-queries";
import { reviewArticle } from "@/features/articles/lib/content-qa";
export const dynamic = "force-dynamic";
export default async function ContentReviewPage() {
  const articles = await listArticles();
  return (
    <AdminLayout
      title="Editorial content review"
      description="Read-only findings with original values. Approve each correction in the article editor; no records are changed here."
    >
      <p className="mb-5">
        Publication ISSN remains owned by the publication configuration. The
        byline proposals below remove only the exact verified publication suffix
        and preserve the remaining author text. They do not guess authors or
        issue-specific identifiers.
      </p>
      {articles
        .map((a) => ({ article: a, findings: reviewArticle(a) }))
        .filter((row) => row.findings.length)
        .map(({ article, findings }) => (
          <details key={article.id} className="border-t py-4">
            <summary>
              {article.title} · {findings.length} checks
            </summary>
            <Link
              className="my-3 inline-block underline"
              href={`/admin/articles/${article.id}/edit`}
            >
              Review in editor →
            </Link>
            {findings.map((f, i) => (
              <div
                className="my-4 max-w-[80ch] break-words border-l pl-4"
                key={i}
              >
                <strong>{f.kind}</strong>
                <p className="text-xs">{f.path}</p>
                <p>Original: {f.original}</p>
                <p>Proposed review: {f.proposal}</p>
              </div>
            ))}
          </details>
        ))}
      <section className="my-8 space-y-3">
        <h2 className="text-xl">Professional topic review</h2>
        <p>
          Consider Hair, Nails, Skin, Business, Interviews and Events only where
          editors confirm sustained coverage. Retain all current category URLs.
          Use reviewed tags to pilot professional topic links before approving
          category migrations.
        </p>
        <p>
          Current inventory:{" "}
          {[...new Set(articles.map((a) => a.category))]
            .map(
              (c) =>
                `${c} (${articles.filter((a) => a.category === c).length})`,
            )
            .join(", ")}
          . Category assignments, title casing and informative image
          descriptions require editorial review.
        </p>
      </section>
    </AdminLayout>
  );
}
