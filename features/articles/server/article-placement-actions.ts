"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { articleAdInfo } from "@/features/advertising/lib/article-slots";
import { articlesTable } from "../db/article-schema";
import { articleAdSettings } from "../db/article-ad-schema";
import type { TiptapDocument } from "../types/article";

const schema = z
  .object({
    articleId: z.uuid(),
    mode: z.enum(["auto", "manual"]),
    count: z.number().int().min(0).max(2147483647),
  })
  .strict();

export async function saveArticleAds(input: unknown) {
  if (!(await hasAdminSession()))
    return { error: "Сессия истекла. Войдите снова." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Проверьте количество рекламных мест." };
  const { articleId, mode, count } = parsed.data;
  try {
    const slug = await db.transaction(async (tx) => {
      const [article] = await tx
        .select({ slug: articlesTable.slug, body: articlesTable.contentJson })
        .from(articlesTable)
        .where(eq(articlesTable.id, articleId))
        .for("share");
      if (!article || count > articleAdInfo(article.body as TiptapDocument).max)
        return null;
      await tx
        .insert(articleAdSettings)
        .values({ articleId, mode, count })
        .onConflictDoUpdate({
          target: articleAdSettings.articleId,
          set: { mode, count },
        });
      return article.slug;
    });
    if (!slug) return { error: "Статья изменилась. Обновите список." };
    revalidatePath("/articles/" + slug);
    revalidatePath("/admin/articles");
    return { ok: true };
  } catch {
    return { error: "Не удалось сохранить рекламу. Повторите попытку." };
  }
}
