import { AdminLayout } from "@/features/admin";
import { ButtonLink } from "@/shared/components/ui";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { CategorySettings } from "@/features/categories/components/CategorySettings";
export default async function CategoriesPage() {
  return <AdminLayout title="Категории" action={<ButtonLink variant="secondary" href="/admin/articles">К статьям</ButtonLink>}><CategorySettings initial={await getCategorySettings()}/></AdminLayout>;
}
