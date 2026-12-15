"use server";
import {
  normalizeCropMetadata,
  type WideCover,
} from "@/features/articles/lib/cover-image-settings";
import { renderWideCover } from "@/features/articles/server/cover-image-rendering";
import { readStoredBlob, storeMedia } from "@/shared/server/media-storage";
import { MAX_COVER_IMAGE_SIZE_BYTES } from "@/features/articles/validation/article-validation";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { defaultLayout } from "../lib/registry";
import { availableDefault, resolveLayout } from "../lib/resolve";
import { getLayoutInventory } from "./inventory";
import { layoutStore } from "./queries";
import { LayoutError } from "./store";

const change = z
  .object({
    articleId: z.uuid().nullable(),
    cover: z
      .object({
        src: z.string().min(1).max(2000),
        alt: z.string().trim().min(1).max(500),
        crop: z.unknown(),
        artwork: z.boolean(),
      })
      .strict()
      .nullable()
      .optional(),
    version: z.number().int().nonnegative(),
  })
  .strict();

export async function chooseFeature(input: unknown) {
  if (!(await hasAdminSession())) return { error: "Войдите снова." };
  const parsed = change.safeParse(input);
  if (!parsed.success) return { error: "Проверьте выбор статьи." };
  const { articleId, version } = parsed.data;
  try {
    const inventory = await getLayoutInventory();
    let cover: WideCover | null | undefined;
    const inputCover = parsed.data.cover;
    if (inputCover !== undefined) {
      if (!articleId || !inventory.articles.some((a) => a.id === articleId))
        return { error: "Статья недоступна." };
      if (!inventory.wideCovers)
        return { error: "Для сохранения обложки нужна миграция 0020." };
      cover = null;
      if (inputCover) {
        try {
          const { src, alt, artwork } = inputCover;
          const original = await readStoredBlob(
            src,
            MAX_COVER_IMAGE_SIZE_BYTES,
          );
          const { crop, data } = await renderWideCover(
            original,
            normalizeCropMetadata(inputCover.crop),
            artwork,
          );
          cover = {
            src,
            alt,
            artwork,
            crop,
            url: await storeMedia(data, "webp", "image/webp"),
          };
        } catch {
          return {
            error:
              "Не удалось подготовить обложку. Проверьте изображение и повторите попытку.",
          };
        }
      }
    }
    const result = await layoutStore.mutate(
      {
        kind: "feature",
        cover,
        articleId,
        summary: articleId
          ? "Выбор статьи для широкой секции"
          : "Автовыбор для широкой секции",
      },
      version,
      availableDefault(defaultLayout(), inventory),
      async (config) => {
        const section = resolveLayout(config, inventory).find(
          (s) => s.config.type === "featureIssue",
        );
        if (articleId && section?.articles[0]?.id !== articleId)
          throw new LayoutError("Статья недоступна.", "validation");
      },
    );
    revalidatePath("/");
    revalidatePath("/admin/articles");
    revalidatePath("/admin/site-layout");
    return { version: result.version };
  } catch (e) {
    return {
      error:
        e instanceof LayoutError
          ? e.message
          : "Не удалось сохранить выбор статьи.",
    };
  }
}
