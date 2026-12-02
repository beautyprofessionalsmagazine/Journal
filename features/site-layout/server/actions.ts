"use server";
import { revalidatePath } from "next/cache";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { getLayoutInventory } from "./inventory";
import { layoutStore, isMissingLayoutSchema } from "./queries";
import { executeLayoutCommand, layoutCommandSchema } from "./service";
import { LayoutError } from "./store";

export async function mutateLayoutAction(input: unknown) {
  try {
    const authorized = await hasAdminSession();
    if (!authorized)
      return {
        ok: false as const,
        code: "unauthorized",
        message: "Сессия завершена. Войдите снова.",
      };
    const inventory = await getLayoutInventory();
    const state = await executeLayoutCommand(
      layoutStore,
      input,
      authorized,
      inventory,
    );
    const kind = layoutCommandSchema.parse(input).kind;
    let cacheWarning = "";
    let revisions:
      | Awaited<ReturnType<typeof layoutStore.revisions>>
      | undefined;
    if (kind !== "save") {
      try {
        revalidatePath("/", "layout");
        revalidatePath("/admin/site-layout");
      } catch {
        cacheWarning =
          "Макет опубликован, но кэш не обновился. Обновите сайт и проверьте кэш.";
      }
      try {
        revisions = await layoutStore.revisions(0, state.draft.pageKey);
      } catch {
        cacheWarning += "Обновите страницу для загрузки изменений.";
      }
    }
    return {
      ok: true as const,
      state,
      revisions,
      message:
        (kind === "save"
          ? "Черновик сохранён."
          : kind === "publish"
            ? "Макет опубликован."
            : "Макет восстановлен и опубликован.") + cacheWarning,
    };
  } catch (error) {
    if (error instanceof LayoutError)
      return { ok: false as const, code: error.code, message: error.message };
    if (isMissingLayoutSchema(error))
      return {
        ok: false as const,
        code: "schema",
        message:
          "Для редактирования требуется миграция хранилища макетов.",
      };
    console.error(
      "[site-layout] Mutation failed",
      error instanceof Error ? error.name : "Неизвестная ошибка",
    );
    return {
      ok: false as const,
      code: "storage",
      message:
        "Не удалось сохранить. Проверьте соединение и повторите попытку.",
    };
  }
}
