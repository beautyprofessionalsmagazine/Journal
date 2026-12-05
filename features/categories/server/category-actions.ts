"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { categorySettings } from "../db/category-schema";
import { supportedCategoryColors } from "../lib/category-colors";
const schema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().refine((v) => supportedCategoryColors.includes(v)),
  subcategoryColors: z
    .record(
      z.string(),
      z.string().refine((v) => supportedCategoryColors.includes(v)),
    )
    .default({}),
  subcategories: z.array(z.string().trim().min(1).max(60)).max(40),
});
export async function saveCategorySettings(input: unknown) {
  if (!(await hasAdminSession())) return { error: "Войдите в панель снова." };
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return { error: "Проверьте категорию, цвет и названия подкатегорий." };
  const value = {
    ...parsed.data,
    subcategories: [...new Set(parsed.data.subcategories)],
    updatedAt: new Date(),
  };
  try {
    await db
      .insert(categorySettings)
      .values(value)
      .onConflictDoUpdate({ target: categorySettings.name, set: value });
    revalidatePath("/admin/articles", "layout");
    revalidatePath("/", "layout");
    return { success: true };
  } catch {
    return {
      error:
        "Не удалось сохранить. Проверьте подключение и миграцию категорий.",
    };
  }
}
