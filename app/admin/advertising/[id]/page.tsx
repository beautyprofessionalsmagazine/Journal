import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { AdminLayout } from "@/features/admin";
import { CampaignEditor } from "@/features/advertising/components/CampaignEditor";
import { readAdInventory } from "@/features/advertising/server/queries";
import "@/features/advertising/components/rotation.css";
import { safeAdvertisingReturn } from "@/features/advertising/lib/dashboard";
import {
  banners,
  fits,
  rotation,
  type CampaignInput,
} from "@/features/advertising/lib/model";

import { adAudit } from "@/features/advertising/db/advertising-schema";
import { db } from "@/shared/lib/db";

export const dynamic = "force-dynamic";
export default async function EditCampaignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    saved?: string;
    step?: string;
    field?: string;
    asset?: string;
    returnTo?: string;
  }>;
}) {
  const { id } = await params;
  const { saved, step, field, asset, returnTo } = await searchParams;
  const back = safeAdvertisingReturn(returnTo);
  const inventory = await readAdInventory();
  const preset = inventory.assets.find((a) => a.id === asset);
  const banner = banners.find((b) => fits(preset, b));
  const initialValues: Partial<CampaignInput> =
    preset && banner ? { [banner.key]: preset.id } : {};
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
      customHeading={inventory.ready}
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
          loop={rotation(inventory.campaigns, inventory.assets)}
          step={step}
          field={field}
          initialValues={initialValues}
          returnTo={back}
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
                pause: "Убрана из ротации",
                ready: "Сохранена готовой",
                activate: "Добавлена в ротацию",
                move: "Изменён порядок",
                seconds: "Изменено время показа",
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
