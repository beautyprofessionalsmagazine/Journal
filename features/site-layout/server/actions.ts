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
        message: "Your session has expired. Sign in again before saving.",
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
          " Publication committed, but cache refresh failed. Refresh the public site and check the deployment cache.";
      }
      try {
        revisions = await layoutStore.revisions(0, state.draft.pageKey);
      } catch {
        cacheWarning += " Refresh to load the latest revision history.";
      }
    }
    return {
      ok: true as const,
      state,
      revisions,
      message:
        (kind === "save"
          ? "Draft saved. The public site is unchanged."
          : kind === "publish"
            ? "Layout published."
            : "Revision restored and published.") + cacheWarning,
    };
  } catch (error) {
    if (error instanceof LayoutError)
      return { ok: false as const, code: error.code, message: error.message };
    if (isMissingLayoutSchema(error))
      return {
        ok: false as const,
        code: "schema",
        message:
          "Layout storage is not installed. Run the reviewed database migration before editing.",
      };
    console.error(
      "[site-layout] Mutation failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return {
      ok: false as const,
      code: "storage",
      message:
        "The change could not be saved. Your input is preserved. Check your connection and retry.",
    };
  }
}
