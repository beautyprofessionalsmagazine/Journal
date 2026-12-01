import { adMessage } from "@/features/advertising/lib/labels";
import { notFound } from "next/navigation";
import {
  readAdInventory,
  pageAdContext,
} from "@/features/advertising/server/queries";
import { planAds, campaignReadiness } from "@/features/advertising/lib/model";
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
  const params = await searchParams;
  const inventory = await readAdInventory();
  const original = inventory.campaigns.find((c) => c.id === params.id);
  if (!original) notFound();
  const campaign = {
    ...original,
    data: original.draft || original.data,
    state: "active" as const,
  };
  const time = new Date(
    Math.max(new Date().getTime(), Date.parse(campaign.data.startsAt)),
  );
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
  const path =
    params.page === "article" && article ? `/articles/${article.slug}` : "/";
  const context = await pageAdContext(path);
  const ads = planAds(
    inventory.campaigns.filter((c) => c.id !== campaign.id).concat(campaign),
    inventory.assets,
    context,
    time,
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
            ? "Кампания выбрана для доступного места."
            : `Кампания не выбрана: ${errors.map(adMessage).join(" ") || "мешают ограничения аудитории, расписания, места, приоритета или количества блоков на странице."}`}
        </p>
        {params.page === "article" && !article && (
          <p>Подходящая опубликованная статья не найдена; показана главная.</p>
        )}
      </div>
      {article && params.page === "article" ? (
        <ArticlePresentation article={article} ads={ads} preview />
      ) : (
        <main>
          <LayoutRenderer layout={layout} inventory={content} ads={ads} />
        </main>
      )}
    </PublicSiteLayout>
  );
}
