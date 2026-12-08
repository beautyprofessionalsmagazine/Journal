import { ArticleAdminListPage } from "@/features/articles/components/ArticleAdminListPage";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ArticleAdminListPage params={await searchParams} />;
}
