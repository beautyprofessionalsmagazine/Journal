import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { AdminLayout } from "@/features/admin";
import { CampaignEditor } from "@/features/advertising/components/CampaignEditor";
import { readAdInventory } from "@/features/advertising/server/queries";
import { readAdSlots } from "@/features/advertising/server/dashboard";
import { safeAdvertisingReturn } from "@/features/advertising/lib/dashboard";
import type { CampaignInput } from "@/features/advertising/lib/model";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { adAudit } from "@/features/advertising/db/advertising-schema";
import { db } from "@/shared/lib/db";
import { ButtonLink } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function EditCampaignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    slot?: string;
    asset?: string;
    returnTo?: string;
  }>;
}) {
  const { id } = await params;
  const { saved, slot, asset, returnTo } = await searchParams;
  const back = safeAdvertisingReturn(returnTo);
  const [inventory, articles] = await Promise.all([
    readAdInventory(),
    listPublishedArticles(),
  ]);
  const slots = inventory.ready
    ? await readAdSlots(
        inventory.campaigns.filter((c) => c.id !== id),
        new Date(),
      )
    : [];
  const presetSlot = slots.find((s) => s.value === slot && s.available);
  const presetAsset = inventory.assets.find((a) => a.id === asset);
  const initialValues: Partial<CampaignInput> = {
    ...(presetSlot
      ? {
          slots: [presetSlot.value],
          format:
            presetSlot.value === "top"
              ? "top"
              : presetSlot.value.startsWith("article:")
                ? "inline"
                : "section",
          pages: [presetSlot.value.startsWith("article:") ? "article" : "home"],
        }
      : {}),
    ...(presetAsset
      ? presetAsset.kind === "captions"
        ? { captionAssetId: presetAsset.id, format: "video" }
        : {
            desktopAssetId: presetAsset.id,
            ...(presetAsset.kind === "video" ? { format: "video" } : {}),
          }
      : {}),
  };
  const initial = inventory.campaigns.find((c) => c.id === id);
  if (id !== "new" && !initial) notFound();
  const history = initial
    ? await db
        .select()
        .from(adAudit)
        .where(eq(adAudit.campaignId, id))
        .orderBy(desc(adAudit.createdAt))
        .limit(20)
    : [];
  // Server request time is serialized once so client hydration uses the same clock.
  // eslint-disable-next-line react-hooks/purity
  const initialTime = Date.now();
  return (
    <AdminLayout
      locale="ru"
      title={initial ? "Редактировать кампанию" : "Создать кампанию"}
      description="Сохраните черновик, проверьте размещения и опубликуйте кампанию или задайте время запуска в UTC."
      action={
        <ButtonLink variant="text" href={back}>
          К списку кампаний
        </ButtonLink>
      }
    >
      {inventory.ready ? (
        <CampaignEditor
          initial={initial}
          initialTime={initialTime}
          initialMessage={
            saved === "draft"
              ? "Черновик сохранён. Опубликованная версия не изменилась."
              : saved === "copy"
                ? "Создана копия кампании в черновиках."
                : ""
          }
          initialAssets={inventory.assets}
          slots={slots}
          initialValues={initialValues}
          returnTo={back}
          categories={[...new Set(articles.map((a) => a.category))]}
          articles={articles.map((a) => ({ id: a.id, title: a.title }))}
        />
      ) : (
        <p role="alert">
          Хранилище рекламы недоступно. Попросите администратора проверить
          миграции.
        </p>
      )}
      {history.length > 0 && (
        <details className="mt-8 border-t pt-4">
          <summary>История кампании</summary>
          {history.map((e) => (
            <p className="py-2 text-sm" key={e.id}>
              {e.createdAt.toISOString()} ·{" "}
              {e.actor === "Администратор" ? "Администратор" : e.actor} ·{" "}
              {{
                save: "Сохранение",
                publish: "Публикация",
                pause: "Приостановка",
                archive: "Архивация",
                duplicate: "Копирование",
              }[e.action] || e.action}{" "}
              · версия {e.version}
            </p>
          ))}
        </details>
      )}
    </AdminLayout>
  );
}
