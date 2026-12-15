"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { adAssetNames } from "../db/advertising-schema";
import {
  campaignCommand,
  writeCampaign,
  CampaignError,
} from "./campaign-service";
export async function mutateCampaignAction(input: unknown) {
  if (!(await hasAdminSession()))
    return { error: "Войдите снова. Ваши изменения остались в форме." };
  const parsed = campaignCommand.safeParse(input);
  if (!parsed.success)
    return {
      error: "Проверьте название, рекламодателя, HTTPS-ссылку и время показа.",
    };
  try {
    const campaign = await writeCampaign(parsed.data);
    revalidatePath("/admin/advertising");
    revalidatePath(`/admin/advertising/${campaign.id}`);
    return { campaign };
  } catch (error) {
    return {
      error:
        error instanceof CampaignError
          ? error.message
          : "Не удалось сохранить кампанию. Проверьте подключение и повторите попытку.",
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
