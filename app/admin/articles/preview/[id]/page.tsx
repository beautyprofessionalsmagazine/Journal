import { eq, and, gt } from "drizzle-orm";
import { notFound } from "next/navigation";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { articlePreviews } from "@/features/articles/db/article-preview-schema";
import { ArticlePresentation } from "@/features/articles/components/ArticleDetailPage";
import type { Article } from "@/features/articles/types/article";
import { PublicSiteLayout } from "@/shared/components/public/PublicSiteLayout";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private article preview",
  robots: { index: false, follow: false },
};
export default async function PreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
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
  return (
    <PublicSiteLayout>
      <p className="border-b p-3 text-center text-sm" role="status">
        Private preview · current editor content · expires in one hour ·
        excluded from metrics
      </p>
      <ArticlePresentation article={article} preview />
    </PublicSiteLayout>
  );
}
