import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { AdminLayout } from "@/features/admin";
import { CampaignEditor } from "@/features/advertising/components/CampaignEditor";
import { readAdInventory } from "@/features/advertising/server/queries";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { SECTION_REGISTRY } from "@/features/site-layout/lib/registry";
import { adAudit } from "@/features/advertising/db/advertising-schema";
import { db } from "@/shared/lib/db";
import { ButtonLink } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function EditCampaignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [inventory, layout, articles] = await Promise.all([
    readAdInventory(),
    getPublishedLayout(),
    listPublishedArticles(),
  ]);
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
  return (
    <AdminLayout
      title={initial ? "Edit campaign" : "Create campaign"}
      description="Save a draft, review real placements, then publish or schedule in UTC."
      action={
        <ButtonLink variant="text" href="/admin/advertising">
          Back to campaigns
        </ButtonLink>
      }
    >
      {inventory.ready ? (
        <CampaignEditor
          initial={initial}
          initialMessage={
            saved === "draft"
              ? "Draft saved. Live delivery is unchanged."
              : saved === "copy"
                ? "Campaign duplicated as a draft."
                : ""
          }
          initialAssets={inventory.assets}
          slots={[
            { value: "top", label: "Above the masthead" },
            ...layout.sections.map((s) => ({
              value: `home:${s.id}`,
              label: `After ${s.copy.title || SECTION_REGISTRY[s.type].label}${s.enabled ? "" : " (hidden)"}`,
            })),
            { value: "article:1", label: "Article · first safe break" },
            { value: "article:2", label: "Article · second safe break" },
          ]}
          categories={[...new Set(articles.map((a) => a.category))]}
          articles={articles.map((a) => ({ id: a.id, title: a.title }))}
        />
      ) : (
        <p role="alert">
          Advertising storage is unavailable. Apply the reviewed migration
          before editing.
        </p>
      )}
      {history.length > 0 && (
        <details className="mt-8 border-t pt-4">
          <summary>Campaign history</summary>
          {history.map((e) => (
            <p className="py-2 text-sm" key={e.id}>
              {e.createdAt.toISOString()} · {e.actor} · {e.action} · revision{" "}
              {e.version}
            </p>
          ))}
        </details>
      )}
    </AdminLayout>
  );
}
