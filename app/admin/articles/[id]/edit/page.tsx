import { ArticleAdminDetailPage } from "@/features/articles/components/ArticleAdminDetailPage";

export const dynamic = "force-dynamic";
// Cover publishing downloads the untouched source, renders four derivatives,
// and uploads them before committing the article. Give that bounded work time
// to finish on deployments that still use the shorter function defaults.
export const maxDuration = 60;

type EditArticlePageProps = {
  searchParams: Promise<{ returnTo?: string }>;
  params: Promise<{
    id: string;
  }>;
};

export default async function EditArticlePage({
  params,
  searchParams,
}: EditArticlePageProps) {
  const { id } = await params;
  const value = (await searchParams).returnTo;
  const returnTo = value?.startsWith("/admin/articles?")
    ? value
    : "/admin/articles";
  return <ArticleAdminDetailPage id={id} returnTo={returnTo} />;
}
