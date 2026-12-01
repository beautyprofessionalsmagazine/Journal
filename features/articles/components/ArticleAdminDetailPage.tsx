import { notFound } from "next/navigation";

import { AdminLayout } from "@/features/admin";
import { ArticleEditorForm } from "@/features/articles/components/ArticleEditorForm";
import { ArticleViewSettingsForm } from "@/features/articles/components/ArticleViewSettingsForm";
import { getArticleById } from "@/features/articles/server/article-queries";
import { ButtonLink } from "@/shared/components/ui";

type ArticleAdminDetailPageProps = {
  id: string;
  returnTo?: string;
};

export async function ArticleAdminDetailPage({
  id,
  returnTo = "/admin/articles",
}: ArticleAdminDetailPageProps) {
  const article = await getArticleById(id);

  if (!article) {
    notFound();
  }

  return (
    <AdminLayout
      action={
        <div className="flex flex-wrap gap-3">
          {article.status === "published" ? (
            <ButtonLink href={`/articles/${article.slug}`} variant="secondary">
              View live
            </ButtonLink>
          ) : null}
          <ButtonLink variant="text" href={returnTo}>
            Back to articles
          </ButtonLink>
        </div>
      }
      description="Edit the story, imagery and publication settings."
      title="Edit Article"
    >
      <ArticleEditorForm article={article} returnTo={returnTo} />
      <details
        id="article-view-settings"
        open
        className="my-8 border-t border-[var(--border-subtle)] pt-5"
      >
        <summary>Advanced: view display settings</summary>
        <ArticleViewSettingsForm article={article} key={article.id} />
      </details>
    </AdminLayout>
  );
}
