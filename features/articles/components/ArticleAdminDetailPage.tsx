import { getArticleTagOptions } from "../server/article-tags";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { notFound } from "next/navigation";

import { AdminLayout } from "@/features/admin";
import { ArticleEditorForm } from "@/features/articles/components/ArticleEditorForm";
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
          <ButtonLink variant="text" href={returnTo}>
            К статьям
          </ButtonLink>
        </div>
      }
      description="Редактирование текста, изображений и публикации."
      title="Редактирование статьи"
    >
      <ArticleEditorForm
        tagOptions={await getArticleTagOptions()}
        categories={await getCategorySettings()}
        article={article}
        returnTo={returnTo}
      />
    </AdminLayout>
  );
}
