import "server-only";
import { cache } from "react";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { defaultLayout } from "../lib/registry";
import { availableDefault } from "../lib/resolve";
import { getLayoutInventory } from "./inventory";
import { createLayoutStore, LayoutError } from "./store";
export const layoutStore = createLayoutStore(db);
export function isMissingLayoutSchema(error: unknown): boolean {
  let current = error;
  for (let depth = 0; current && depth < 5; depth++) {
    if (
      typeof current === "object" &&
      "code" in current &&
      current.code === "42P01"
    )
      return true;
    current =
      typeof current === "object" && "cause" in current ? current.cause : null;
  }
  return false;
}
export const getPublishedLayout = cache(async (pageKey = "home") => {
  const inventory = await getLayoutInventory();
  const fallback = availableDefault(defaultLayout(pageKey), inventory);
  try {
    return await layoutStore.readPublished(fallback);
  } catch (error) {
    if (isMissingLayoutSchema(error)) return fallback;
    throw error;
  }
});
export async function getLayoutEditorState(offset = 0, pageKey = "home") {
  if (!(await hasAdminSession()))
    throw new LayoutError("Войдите для редактирования макета.", "unauthorized");
  const inventory = await getLayoutInventory();
  const fallback = availableDefault(defaultLayout(pageKey), inventory);
  try {
    const [state, revisions] = await Promise.all([
      layoutStore.read(fallback),
      layoutStore.revisions(offset, pageKey),
    ]);
    return { state, revisions, inventory, schemaReady: true };
  } catch (error) {
    if (!isMissingLayoutSchema(error)) throw error;
    return {
      state: {
        draft: fallback,
        published: fallback,
        version: 0,
        publishedAt: null,
        publishedBy: null,
        summary: null,
      },
      revisions: [],
      inventory,
      schemaReady: false,
    };
  }
}
