"use server";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { articlePreviews } from "../db/article-preview-schema";
import { lt } from "drizzle-orm";
import {
  getArticleInputFromFormData,
  validateArticleInput,
} from "../validation/article-validation";
import { createCoverImageData } from "../lib/cover-image-settings";
export async function previewArticleAction(data: FormData) {
  if (!(await hasAdminSession()))
    return { error: "Войдите снова для предпросмотра." };
  const parsed = validateArticleInput(getArticleInputFromFormData(data));
  if (!parsed.success)
    return {
      error:
        "Заполните обязательные поля и исправьте ссылки перед предпросмотром.",
    };
  const input = parsed.data;
  const now = new Date();
  try {
    await db.delete(articlePreviews).where(lt(articlePreviews.expiresAt, now));
    const [preview] = await db
      .insert(articlePreviews)
      .values({
        expiresAt: new Date(now.getTime() + 3600000),
        article: {
          ...input,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
          publishedAt: input.publishedAt || now,
          description: input.description || null,
          tags: input.tags,
          views: 0,
          manualViews: 0,
          viewCountMode: "actual",
          coverImage: input.coverImage
            ? createCoverImageData(
                input.coverImage,
                input.coverImageAlt || "",
                input.coverImageSettings,
              )
            : null,
        },
      })
      .returning({ id: articlePreviews.id });
    return { url: `/admin/articles/preview/${preview.id}` };
  } catch {
    return {
      error:
        "Хранилище предпросмотра недоступно. Статья не изменена. Обратитесь к администратору.",
    };
  }
}
