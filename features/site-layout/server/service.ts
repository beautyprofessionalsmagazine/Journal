import { z } from "zod";
import { editablePageKey } from "../lib/pages";
import {
  defaultLayout,
  layoutSchema,
  type LayoutInventory,
} from "../lib/registry";
import { availableDefault, publicationErrors } from "../lib/resolve";
import { LayoutError, type LayoutStore } from "./store";
const summarySchema = z
  .string()
  .trim()
  .min(3, "Опишите публикацию: не менее 3 символов.")
  .max(240)
  .refine((s) => !/[<>]/.test(s), "Используйте обычный текст.");
export const layoutCommandSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("save"),
      expectedVersion: z.number().int().min(0),
      config: layoutSchema.refine(layout=>editablePageKey.safeParse(layout.pageKey).success),
    })
    .strict(),
  z
    .object({
      kind: z.literal("publish"),
      pageKey: editablePageKey.default("home"),
      expectedVersion: z.number().int().min(0),
      summary: summarySchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("rollback"),
      pageKey: editablePageKey.default("home"),
      expectedVersion: z.number().int().min(0),
      summary: summarySchema,
      revisionId: z.uuid(),
    })
    .strict(),
]);
export async function executeLayoutCommand(
  store: LayoutStore,
  input: unknown,
  authorized: boolean,
  inventory: LayoutInventory,
) {
  if (!authorized)
    throw new LayoutError(
      "Сессия завершена. Войдите снова перед сохранением.",
      "unauthorized",
    );
  const parsed = layoutCommandSchema.safeParse(input);
  if (!parsed.success)
    throw new LayoutError(
      parsed.error.issues.map((i) => i.message).join(" "),
      "validation",
    );
  const command = parsed.data;
  const fallback = availableDefault(
    defaultLayout(
      command.kind === "save" ? command.config.pageKey : command.pageKey,
    ),
    inventory,
  );
  return store.mutate(
    command,
    command.expectedVersion,
    fallback,
    async (config) => {
      const errors = publicationErrors(config, inventory);
      if (errors.length) throw new LayoutError(errors.join(" "), "validation");
    },
  );
}
