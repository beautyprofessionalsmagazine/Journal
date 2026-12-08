import { adMessage } from "@/features/advertising/lib/labels";
import { notFound } from "next/navigation";
import {
  readAdInventory,
  pageAdContext,
} from "@/features/advertising/server/queries";
import { campaignPreviewPlan } from "@/features/advertising/lib/preview-plan";
import { CategoryPage } from "@/features/categories/components/CategoryPage";
import { categoryConfigs } from "@/features/categories/data/categories";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { campaignReadiness } from "@/features/advertising/lib/model";
import { PublicSiteLayout } from "@/shared/components/public";
import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { getLayoutInventory } from "@/features/site-layout/server/inventory";
import {
  getArticleById,
  listPublishedArticles,
} from "@/features/articles/server/article-queries";
import { ArticlePresentation } from "@/features/articles/components/ArticleDetailPage";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Закрытый предпросмотр кампании",
  robots: { index: false, follow: false },
};
export default async function CampaignPreview({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; page?: string }>;
}) {
  if(!(await hasAdminSession())) notFound();
  const params = await searchParams;
  const inventory = await readAdInventory();
  const original = inventory.campaigns.find((c) => c.id === params.id);
  if (!original) notFound();
  const campaign = {
    ...original,
    data: original.draft || original.data,
    state: "active" as const,
  };
  const candidates =
    params.page === "article" ? await listPublishedArticles() : [];
  const articleId =
    campaign.data.articleIds[0] ||
    candidates.find(
      (a) =>
        !campaign.data.categories.length ||
        campaign.data.categories.includes(a.category),
    )?.id;
  const article = articleId ? await getArticleById(articleId) : null;
  const category=categoryConfigs.find(c=>campaign.data.categories.includes(c.name))||categoryConfigs[0];
  const path = params.page==="category"?`/category/${category.slug}`:
    params.page === "article" && article ? `/articles/${article.slug}` : "/";
  const context = await pageAdContext(path);
  const {
    ads,
    time,
  } = campaignPreviewPlan(
    original,
    inventory.campaigns,
    inventory.assets,
    context,
    new Date(),
  );
  const [layout, content] = await Promise.all([
    getPublishedLayout(),
    getLayoutInventory(),
  ]);
  const selected = ads.some((a) => a.campaign.id === campaign.id);
  const errors = campaignReadiness(campaign.data, inventory.assets);
  return (
    <PublicSiteLayout previewAds={ads}>
      <div className="border-b p-4 text-sm" role="status">
        <strong>Закрытый предпросмотр кампании</strong> · {time.toISOString()} ·{" "}
        {ads.length}/2 блоков · не учитывается в статистике.
        <p>
          {selected
            ? "Кампания показана на странице."
            : `Кампания не выбрана: ${errors.map(adMessage).join(" ") || "проверьте выбранные страницы, материалы и расписание."}`}
        </p>
        {params.page === "article" && !article && (
          <p>Подходящая опубликованная статья не найдена; показана главная.</p>
        )}
      </div>
      {article && params.page === "article" ? (
        <ArticlePresentation article={article} ads={ads} preview />
      ) : params.page==="category" ? <CategoryPage slug={category.slug}/> : (
        <main>
          <LayoutRenderer preview layout={layout} inventory={content} ads={ads} />
        </main>
      )}
    </PublicSiteLayout>
  );
}
