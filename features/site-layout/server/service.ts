import { z } from "zod";
import {
  DEFAULT_LAYOUT,
  layoutSchema,
  type LayoutInventory,
} from "../lib/registry";
import { availableDefault, publicationErrors } from "../lib/resolve";
import { LayoutError, type LayoutStore } from "./store";
const summarySchema = z
  .string()
  .trim()
  .min(3, "Describe this publication in at least 3 characters.")
  .max(240)
  .refine((s) => !/[<>]/.test(s), "Use plain text.");
export const layoutCommandSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("save"),
      expectedVersion: z.number().int().min(0),
      config: layoutSchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("publish"),
      expectedVersion: z.number().int().min(0),
      summary: summarySchema,
    })
    .strict(),
  z
    .object({
      kind: z.literal("rollback"),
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
      "Your session has expired. Sign in again before saving.",
      "unauthorized",
    );
  const parsed = layoutCommandSchema.safeParse(input);
  if (!parsed.success)
    throw new LayoutError(
      parsed.error.issues.map((i) => i.message).join(" "),
      "validation",
    );
  const command = parsed.data;
  const fallback = availableDefault(DEFAULT_LAYOUT, inventory);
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
