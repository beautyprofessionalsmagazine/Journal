"use server";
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
    const result = await layoutStore.mutate(
      {
        kind: "feature",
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
