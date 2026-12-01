import { adMessage } from "@/features/advertising/lib/labels";
import { notFound } from "next/navigation";
import {
  readAdInventory,
  pageAdContext,
} from "@/features/advertising/server/queries";
import { campaignPreviewPlan } from "@/features/advertising/lib/preview-plan";
import { SlotThumbnail } from "@/features/advertising/components/SlotThumbnail";
import { readAdSlots } from "@/features/advertising/server/dashboard";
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
  const path =
    params.page === "article" && article ? `/articles/${article.slug}` : "/";
  const context = await pageAdContext(path);
  const {
    ads,
    time,
    candidates: eligibleCandidates,
  } = campaignPreviewPlan(
    original,
    inventory.campaigns,
    inventory.assets,
    context,
    new Date(),
  );
  const slots = await readAdSlots(inventory.campaigns, time);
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
        <details className="campaign-preview-candidates" open>
          <summary>
            Возможные места: {eligibleCandidates.length} · сохранённый черновик
          </summary>
          <p>
            Кандидаты проверены по аудитории, расписанию и доступному контенту.
            На странице ниже показан итоговый выбор с учётом других кампаний: не
            более одного блока этой кампании.
          </p>
          <ul>
            {eligibleCandidates.map((candidate) => (
              <li key={candidate.slot} data-preview-candidate={candidate.slot}>
                <SlotThumbnail slot={candidate.slot} />
                <span>
                  {slots.find((s) => s.value === candidate.slot)?.label ||
                    candidate.slot}
                  <strong>
                    {ads.some(
                      (ad) =>
                        ad.campaign.id === campaign.id &&
                        ad.slot === candidate.slot,
                    )
                      ? "Выбрано для показа"
                      : "Возможное место · не показано"}
                  </strong>
                </span>
              </li>
            ))}
          </ul>
          {!eligibleCandidates.length && (
            <p>Нет подходящих мест для этой страницы и времени.</p>
          )}
        </details>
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
