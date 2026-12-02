import { eq, and, gt } from "drizzle-orm";
import { notFound } from "next/navigation";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { articlePreviews } from "@/features/articles/db/article-preview-schema";
import { ArticlePreviewContent } from "@/features/articles/components/ArticlePreviewContent";
import type { Article } from "@/features/articles/types/article";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Предпросмотр статьи",
  robots: { index: false, follow: false },
};
export default async function PreviewPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>; searchParams: Promise<{context?:string}>;
}) {
  if (!(await hasAdminSession())) notFound();
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const [record] = await db
    .select()
    .from(articlePreviews)
    .where(
      and(
        eq(articlePreviews.id, id),
        gt(articlePreviews.expiresAt, new Date()),
      ),
    );
  if (!record) notFound();
  const raw = record.article as Article;
  const article = {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
    publishedAt: raw.publishedAt ? new Date(raw.publishedAt) : null,
  };
  return <ArticlePreviewContent article={article} context={(await searchParams).context} />;
}
