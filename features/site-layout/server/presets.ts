"use server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { siteLayoutPresets } from "../db/site-layout-schema";
import { editablePageKey } from "../lib/pages";
import { layoutSchema } from "../lib/registry";
export async function listLayoutPresets(pageKey: string) {
  if (!(await hasAdminSession())) return [];
  try {
    return await db
      .select()
      .from(siteLayoutPresets)
      .where(eq(siteLayoutPresets.pageKey, pageKey))
      .orderBy(desc(siteLayoutPresets.createdAt))
      .limit(100);
  } catch {
    return [];
  }
}
export async function saveLayoutPreset(input: unknown) {
  if (!(await hasAdminSession())) return { error: "Войдите в панель снова." };
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(80),
      config: layoutSchema.refine(
        (l) => editablePageKey.safeParse(l.pageKey).success,
      ),
    })
    .safeParse(input);
  if (!parsed.success) return { error: "Укажите название и проверьте макет." };
  try {
    const [preset] = await db
      .insert(siteLayoutPresets)
      .values({ ...parsed.data, pageKey: parsed.data.config.pageKey })
      .returning();
    return { preset };
  } catch {
    return {
      error: "Не удалось сохранить макет. Проверьте подключение и миграцию.",
    };
  }
}
