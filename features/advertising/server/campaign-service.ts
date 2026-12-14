import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { adCampaigns, adAudit, adAssets } from "../db/advertising-schema";
import {
  campaignSchema,
  campaignReadiness,
  rotation,
  type Campaign,
  type Asset,
} from "../lib/model";

const revision = { id: z.uuid(), version: z.number().int().positive() };
export const campaignCommand = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.enum(["save", "publish", "ready"]),
    id: z.uuid().optional(),
    version: z.number().int().nonnegative(),
    data: campaignSchema,
  }),
  z.strictObject({
    kind: z.enum(["pause", "activate", "duplicate", "archive"]),
    ...revision,
  }),
  z.strictObject({
    kind: z.literal("seconds"),
    ...revision,
    seconds: campaignSchema.shape.rotationSeconds,
  }),
  z.strictObject({
    kind: z.literal("move"),
    ...revision,
    direction: z.enum(["earlier", "later"]),
    neighbor: z.strictObject(revision),
  }),
]);
export class CampaignError extends Error {}
const conflict =
  "Другой редактор изменил кампанию или порядок. Скопируйте свои изменения и обновите страницу.";
export async function writeCampaign(command: z.infer<typeof campaignCommand>) {
  return db.transaction(async (tx) => {
    // Joining an empty loop must serialize too, even when there are no rows to lock.
    const changesLoop = ["activate", "publish", "move", "ready"].includes(
      command.kind,
    );
    if (changesLoop)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext('journal:advertising:rotation'))`,
      );
    const rows = await tx
      .select()
      .from(adCampaigns)
      .where(
        or(
          command.id ? eq(adCampaigns.id, command.id) : undefined,
          changesLoop ? eq(adCampaigns.state, "active") : sql`false`,
        ),
      )
      .orderBy(adCampaigns.id)
      .for("update");
    const raw = rows.find((row) => row.id === command.id);
    if (
      command.id
        ? !raw || raw.version !== command.version
        : command.version !== 0
    )
      throw new CampaignError(conflict);
    const normalize = (row: (typeof rows)[number]): Campaign => ({
      ...row,
      state: row.state as Campaign["state"],
      data: campaignSchema.parse(row.data),
      draft: row.draft && campaignSchema.parse(row.draft),
    });
    const current = raw && normalize(raw);
    const save = async (
      values: typeof adCampaigns.$inferInsert,
      id?: string,
    ) => {
      const [row] = id
        ? await tx
            .update(adCampaigns)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(adCampaigns.id, id))
            .returning()
        : await tx.insert(adCampaigns).values(values).returning();
      await tx.insert(adAudit).values({
        campaignId: row.id,
        version: row.version,
        action: command.kind,
      });
      return normalize(row);
    };
    if (command.kind === "save") {
      const draft = {
        ...command.data,
        rotationOrder: current?.data.rotationOrder ?? 0,
      };
      return save(
        {
          data: current?.data ?? draft,
          draft,
          state: current?.state ?? "draft",
          version: command.version + 1,
        },
        current?.id,
      );
    }
    if (command.kind === "duplicate" && current) {
      const source = current.draft ?? current.data;
      const copy = {
        ...source,
        name: source.name.slice(0, 112) + " (копия)",
        rotationOrder: 0,
        includeInRotation: true,
      };
      return save({ data: copy, draft: copy, state: "draft", version: 1 });
    }
    if (current && (command.kind === "archive" || command.kind === "pause")) {
      return save(
        {
          data: { ...current.data, includeInRotation: false },
          draft: current.draft && {
            ...current.draft,
            includeInRotation: false,
          },
          state: command.kind === "archive" ? "archived" : "paused",
          version: current.version + 1,
        },
        current.id,
      );
    }
    if (command.kind === "seconds" && current) {
      const patch = { rotationSeconds: command.seconds };
      return save(
        {
          data: { ...current.data, ...patch },
          draft: current.draft && { ...current.draft, ...patch },
          state: current.state,
          version: current.version + 1,
        },
        current.id,
      );
    }
    const assets = (await tx.select().from(adAssets)) as Asset[];
    const loop = rotation(
      rows.filter((r) => r.state === "active").map(normalize),
      assets,
    );
    const index = loop.findIndex((c) => c.id === command.id);
    if (command.kind === "move" && current) {
      const other = loop[index + (command.direction === "earlier" ? -1 : 1)];
      if (
        index < 0 ||
        other?.id !== command.neighbor.id ||
        other.version !== command.neighbor.version
      )
        throw new CampaignError(conflict);
      const move = (record: Campaign, rotationOrder: number) =>
        save(
          {
            data: { ...record.data, rotationOrder },
            draft: record.draft && { ...record.draft, rotationOrder },
            version: record.version + 1,
            state: "active",
          },
          record.id,
        );
      await move(other, current.data.rotationOrder);
      return move(current, other.data.rotationOrder);
    }
    // Overview activation must never promote unrelated saved creative edits.
    const source = "data" in command ? command.data : current?.data;
    if (!source) throw new CampaignError(conflict);
    const errors = campaignReadiness(source, assets);
    if (errors.length)
      throw new CampaignError("Заполните: " + errors.join(", "));
    const active = command.kind !== "ready";
    const rotationOrder =
      active && index < 0
        ? (loop.at(-1)?.data.rotationOrder ?? 0) + 1
        : (current?.data.rotationOrder ?? 0);
    const patch = { rotationOrder, includeInRotation: active };
    const data = { ...source, ...patch };
    const draft =
      command.kind === "activate" && current?.draft
        ? { ...current.draft, ...patch }
        : data;
    return save(
      {
        data,
        draft,
        state: active ? "active" : "paused",
        version: command.version + 1,
      },
      current?.id,
    );
  });
}
