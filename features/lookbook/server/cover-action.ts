"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { storeMedia } from "@/shared/server/media-storage";
import { issuePreviews } from "../db/issue-preview-schema";
import { getLookbooks } from "./lookbook-queries";
import { generateIssuePreview } from "./issue-preview";

export async function changeIssueCover(
  id: string,
  sourceUrl: string,
  image: Blob | null,
) {
  if (!(await hasAdminSession())) return { error: "Войдите в панель снова." };
  try {
    const issue = (await getLookbooks()).find(
      (i) => i.id === id && i.fileUrl === sourceUrl,
    );
    if (!issue) return { error: "Выпуск изменился. Обновите страницу." };
    let preview;
    if (image === null) {
      preview = await generateIssuePreview(issue.fileUrl, true);
    } else {
      if (!(image instanceof Blob) || !image.size || image.size > 900000)
        return { error: "Не удалось подготовить обложку." };
      const cover = sharp(Buffer.from(await image.arrayBuffer()), {
        limitInputPixels: 6000000,
      });
      if (!["webp", "jpeg", "png"].includes((await cover.metadata()).format))
        return { error: "Выберите изображение JPG, PNG или WebP." };
      const bytes = await cover
        .rotate()
        .resize({ width: 1800, withoutEnlargement: true })
        .webp({ quality: 92 })
        .toBuffer();
      // Keep the PDF's dimensions and page count, including for legacy issues.
      await generateIssuePreview(issue.fileUrl);
      const coverUrl = await storeMedia(bytes, "webp", "image/webp");
      [preview] = await db
        .update(issuePreviews)
        .set({ coverUrl })
        .where(eq(issuePreviews.sourceUrl, issue.fileUrl))
        .returning();
    }
    for (const path of ["/", "/lookbook", "/admin/lookbook", "/current-issue"])
      revalidatePath(path);
    return { coverUrl: preview.coverUrl, pageCount: preview.pageCount };
  } catch {
    return { error: "Не удалось сохранить обложку. Повторите попытку." };
  }
}
