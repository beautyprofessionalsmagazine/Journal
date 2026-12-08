"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import {
  adCampaigns,
  adAssets,
  adAudit,
  adAssetNames,
} from "../db/advertising-schema";
import {
  campaignSchema,
  campaignReadiness,
  type Campaign,
  type Asset,
} from "../lib/model";
const command = z
  .object({
    kind: z.enum(["save", "publish", "pause", "duplicate", "archive"]),
    id: z.uuid().optional(),
    version: z.number().int().min(0),
    data: campaignSchema.optional(),
  })
  .strict();
export async function mutateCampaignAction(input: unknown) {
  if (!(await hasAdminSession()))
    return { error: "Sign in again. Your local changes are preserved." };
  const parsed = command.safeParse(input);
  if (!parsed.success)
    return {
      error: "Проверьте название, рекламодателя, ссылку HTTPS и даты кампании.",
    };
  const c = parsed.data;
  try {
    const result = await db.transaction(async (tx) => {
      const [current] = c.id
        ? await tx
            .select()
            .from(adCampaigns)
            .where(eq(adCampaigns.id, c.id))
            .for("update")
        : [];
      if (c.id && (!current || current.version !== c.version))
        throw new Error(
          "Another editor changed this campaign. Reload before saving; copy your local changes first.",
        );
      if (!current && c.kind !== "save")
        throw new Error("Save this draft first.");
      let values: typeof adCampaigns.$inferInsert;
      if (!current) {
        if (!c.data) throw new Error("Enter campaign details.");
        values = { data: c.data, draft: c.data, state: "draft", version: 1 };
      } else {
        const draft =
          c.kind === "save" ? c.data : current.draft || current.data;
        if (!draft) throw new Error("Enter campaign details.");
        if (c.kind === "publish") {
          const assets = await tx.select().from(adAssets);
          const errors = campaignReadiness(draft, assets as Asset[]);
          if (draft.endsAt && Date.parse(draft.endsAt) <= Date.now())
            errors.push("Choose a future end time.");
          if (errors.length) throw new Error(errors.join(" "));
        }
        values = {
          data:
            c.kind === "publish" || c.kind === "duplicate"
              ? draft
              : current.data,
          draft,
          version: c.kind === "duplicate" ? 1 : current.version + 1,
          state:
            c.kind === "publish"
              ? "active"
              : c.kind === "pause"
                ? "paused"
                : c.kind === "archive"
                  ? "archived"
                  : c.kind === "duplicate"
                    ? "draft"
                    : current.state,
          updatedAt: new Date(),
        };
        if (c.kind === "duplicate") {
          values.data = {
            ...draft,
            name: `${draft.name.slice(0, 112)} (копия)`,
          };
          values.draft = values.data;
        }
      }
      const [saved] =
        !current || c.kind === "duplicate"
          ? await tx.insert(adCampaigns).values(values).returning()
          : await tx
              .update(adCampaigns)
              .set(values)
              .where(eq(adCampaigns.id, current.id))
              .returning();
      await tx.insert(adAudit).values({
        campaignId: saved.id,
        version: saved.version,
        action: c.kind,
      });
      return saved as Campaign;
    });
    revalidatePath("/admin/advertising");
    revalidatePath(`/admin/advertising/${result.id}`);
    // Public eligibility is read on every request; no broad editorial invalidation is needed.
    return {
      campaign: result,
      message:
        c.kind === "save"
          ? "Draft saved. Live delivery is unchanged."
          : c.kind === "publish"
            ? "Campaign published; schedule and page limits apply."
            : `Campaign ${c.kind === "duplicate" ? "duplicated as a draft" : c.kind === "pause" ? "paused" : "archived"}.`,
    };
  } catch (error) {
    return {
      error:
        error instanceof Error &&
        /editor|draft|details|Upload|Supply|Video|creative|Choose|Add |Review |caption|Homepage|End|poster|format|placement|animation|mobile|destination|publish/i.test(
          error.message,
        )
          ? error.message
          : "Campaign storage is unavailable. Check setup and retry. Your changes are preserved.",
    };
  }
}

export async function renameAdAssetAction(input: unknown) {
  if (!(await hasAdminSession()))
    return { error: "Войдите, чтобы переименовать материал." };
  const parsed = z
    .object({ id: z.uuid(), name: z.string().trim().min(1).max(120) })
    .strict()
    .safeParse(input);
  if (!parsed.success)
    return { error: "Введите название от 1 до 120 символов." };
  try {
    await db
      .insert(adAssetNames)
      .values({ assetId: parsed.data.id, name: parsed.data.name })
      .onConflictDoUpdate({
        target: adAssetNames.assetId,
        set: { name: parsed.data.name },
      });
    revalidatePath("/admin/advertising");
    return { name: parsed.data.name };
  } catch {
    return {
      error:
        "Не удалось сохранить название. Проверьте подключение и миграцию медиатеки.",
    };
  }
}
