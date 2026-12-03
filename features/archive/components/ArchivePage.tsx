import Link from "next/link";
import { ArticleMetadata } from "@/features/articles/components/ArticleMetadata";
import { groupArchiveByMonth } from "@/features/archive/lib/archive-months";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { PublicInfoPage } from "@/shared/components/public";
import { EmptyState, TextLink } from "@/shared/components/ui";

export async function ArchivePage() {
  const articles = await listPublishedArticles();
  const months = groupArchiveByMonth(articles);

  return (
    <PublicInfoPage
      description="A chronological archive of published Beauty Professionals Magazine stories."
      title="Archive"
    >
      {months.length ? <>
        <nav aria-label="Archive months" className="mb-10 flex flex-wrap gap-x-6 gap-y-3 border-b border-[var(--border-subtle)] pb-6">
          {months.map((month) => <TextLink key={month.id} href={`#${month.id}`}>
            {month.label} ({month.articles.length})
          </TextLink>)}
        </nav>
        <div className="space-y-12">
          {months.map((month) => <section key={month.id} id={month.id} aria-labelledby={`${month.id}-title`} className="scroll-mt-24">
            <h2 id={`${month.id}-title`} className="mb-6 text-[clamp(1.875rem,3.2vw,2.875rem)] leading-tight">{month.label}</h2>
            <ol className="grid gap-x-10 md:grid-cols-2">
              {month.articles.map((article) => <li key={article.id} className="border-t border-[var(--border-subtle)] py-5">
                <article>
                  <p className="mb-2 text-base text-[var(--text-muted)]">{article.category}</p>
                  <h3 className="mb-3 text-[clamp(1.25rem,2.2vw,1.75rem)] leading-[1.2]">
                    <Link className="focus-ring hover:underline underline-offset-4" href={`/articles/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <ArticleMetadata article={article} compact />
                </article>
              </li>)}
            </ol>
          </section>)}
        </div>
      </> : <EmptyState title="No published stories yet" description="Published stories will appear in this archive by month." kicker="" headingLevel={2} />}
    </PublicInfoPage>
  );
}
