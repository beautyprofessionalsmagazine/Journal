import { getArticleTagOptions } from "../server/article-tags";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { AdminLayout } from "@/features/admin";
import { ArticleEditorForm } from "@/features/articles/components/ArticleEditorForm";
import { ButtonLink } from "@/shared/components/ui";

export async function ArticleAdminCreatePage() {
  return (
    <AdminLayout
      action={
        <ButtonLink href="/admin/articles" variant="secondary">
          К статьям
        </ButtonLink>
      }
      description="Текст, обложка и публикация."
      title="Новая статья"
    >
      <ArticleEditorForm
        tagOptions={await getArticleTagOptions()}
        categories={await getCategorySettings()}
      />
    </AdminLayout>
  );
}
