"use server";
import { z } from "zod";
import { and, eq, sql, getTableColumns } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { articlesTable } from "../db/article-schema";
import {
  normalizeCoverImageData,
  normalizeCoverImageSettings,
  createCoverImageData,
} from "../lib/cover-image-settings";
import { generateCoverImageVariants } from "./cover-image-generation";
import { revalidateArticleSurfaces } from "./article-revalidation";
const schema = z.object({
  id: z.uuid(),
  updatedAt: z.iso.datetime(),
  src: z.string().min(1).max(2000),
  alt: z.string().trim().min(1).max(500),
  settings: z.unknown(),
});
/** A cover-only mutation cannot overwrite editorial content or publication dates. */
export async function updateArticleCover(input: unknown) {
  if (!(await hasAdminSession()))
    return { error: "Сессия завершена. Войдите снова." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Проверьте обложку и её описание." };
  const v = parsed.data;
  try {
    const [current] = await db
      .select({
        ...getTableColumns(articlesTable),
        timestampToken: sql<string>`${articlesTable.updatedAt}::text`,
      })
      .from(articlesTable)
      .where(eq(articlesTable.id, v.id))
      .limit(1);
    if (!current) return { error: "Статья не найдена." };
    if (current.updatedAt.toISOString() !== v.updatedAt)
      return { error: "Статья изменена другим редактором. Обновите список." };
    const original = normalizeCoverImageData(current.coverImage);
    if (v.src !== original?.src && !z.url().refine(value=>{const url=new URL(value);return url.protocol==="https:"&&url.hostname.endsWith(".public.blob.vercel-storage.com")&&!url.username&&!url.password;}).safeParse(v.src).success)
      return { error: "Выберите загруженное изображение." };
    const settings = await generateCoverImageVariants({
      sourceUrl: v.src,
      slug: current.slug,
      settings: normalizeCoverImageSettings(v.settings),
    });
    const coverImage = createCoverImageData(v.src, v.alt, settings);
    const [saved] = await db
      .update(articlesTable)
      .set({ coverImage, updatedAt: new Date() })
      .where(
        and(
          eq(articlesTable.id, v.id),
          sql`${articlesTable.updatedAt}=${current.timestampToken}::timestamptz`,
        ),
      )
      .returning({ id: articlesTable.id });
    if (!saved)
      return {
        error: "Статья изменилась во время сохранения. Обновите список.",
      };
    revalidateArticleSurfaces(current.slug);
    revalidatePath("/admin/articles");
    return { ok: true };
  } catch {
    return {
      error:
        "Не удалось подготовить обложку. Оригинал сохранён; повторите попытку.",
    };
  }
}
