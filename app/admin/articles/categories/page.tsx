import Link from "next/link";
import { AdminLayout } from "@/features/admin";
import { ButtonLink } from "@/shared/components/ui";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { CategorySettings } from "@/features/categories/components/CategorySettings";
export default async function CategoriesPage() {
  return (
    <AdminLayout
      context={
        <nav className="article-library-tabs" aria-label="Работа со статьями">
          <Link href="/admin/articles">Все статьи</Link>
          <Link href="/admin/articles?tab=statistics&sort=views">
            Статистика
          </Link>
          <Link href="/admin/articles/categories" aria-current="page">
            Категории
          </Link>
        </nav>
      }
      title="Категории"
      action={
        <ButtonLink variant="secondary" href="/admin/articles">
          К статьям
        </ButtonLink>
      }
    >
      <CategorySettings initial={await getCategorySettings()} />
    </AdminLayout>
  );
}
