import { and, desc, eq } from "drizzle-orm";
import type { db } from "@/shared/lib/db";
import { siteLayoutRevisions, sitePageLayouts } from "../db/site-layout-schema";
import { layoutSchema, type SitePageLayout } from "../lib/registry";

export class LayoutError extends Error {
  code: "conflict" | "validation" | "unauthorized" | "notFound";
  constructor(message: string, code: LayoutError["code"]) {
    super(message);
    this.code = code;
  }
}
export type LayoutState = {
  draft: SitePageLayout;
  published: SitePageLayout;
  version: number;
  publishedAt: Date | null;
  publishedBy: string | null;
  summary: string | null;
};
export type LayoutCommand =
  | { kind: "save"; config: SitePageLayout }
  | { kind: "publish"; summary: string }
  | { kind: "rollback"; revisionId: string; summary: string };

/** Injected database keeps the transaction contract directly integration-testable. */
export function createLayoutStore(database: typeof db) {
  return {
    async readPublished(fallback: SitePageLayout): Promise<SitePageLayout> {
      const [row] = await database
        .select({ published: sitePageLayouts.published })
        .from(sitePageLayouts)
        .where(eq(sitePageLayouts.pageKey, fallback.pageKey));
      return row ? layoutSchema.parse(row.published) : fallback;
    },
    async read(fallback: SitePageLayout): Promise<LayoutState> {
      const [row] = await database
        .select()
        .from(sitePageLayouts)
        .where(eq(sitePageLayouts.pageKey, fallback.pageKey));
      if (!row)
        return {
          draft: fallback,
          published: fallback,
          version: 0,
          publishedAt: null,
          publishedBy: null,
          summary: null,
        };
      return {
        ...row,
        draft: layoutSchema.parse(row.draft),
        published: layoutSchema.parse(row.published),
      };
    },
    async revisions(offset = 0, pageKey = "home") {
      return database
        .select({
          id: siteLayoutRevisions.id,
          version: siteLayoutRevisions.version,
          actor: siteLayoutRevisions.actor,
          summary: siteLayoutRevisions.summary,
          createdAt: siteLayoutRevisions.createdAt,
        })
        .from(siteLayoutRevisions)
        .where(eq(siteLayoutRevisions.pageKey, pageKey))
        .orderBy(desc(siteLayoutRevisions.version))
        .limit(20)
        .offset(offset);
    },
    async mutate(
      command: LayoutCommand,
      expectedVersion: number,
      fallback: SitePageLayout,
      validatePublication: (config: SitePageLayout) => Promise<void>,
    ): Promise<LayoutState> {
      if (
        command.kind === "save" &&
        command.config.pageKey !== fallback.pageKey
      )
        throw new LayoutError("Page identity does not match.", "validation");
      return database.transaction(async (tx) => {
        const inserted = await tx
          .insert(sitePageLayouts)
          .values({
            pageKey: fallback.pageKey,
            draft: fallback,
            published: fallback,
            version: 0,
          })
          .onConflictDoNothing()
          .returning();
        if (inserted.length)
          await tx.insert(siteLayoutRevisions).values({
            pageKey: fallback.pageKey,
            config: fallback,
            version: 0,
            actor: "System",
            summary: "Initial published defaults",
          });
        const [row] = await tx
          .select()
          .from(sitePageLayouts)
          .where(eq(sitePageLayouts.pageKey, fallback.pageKey))
          .for("update");
        if (row.version !== expectedVersion)
          throw new LayoutError(
            "This layout was changed in another session. Reload the latest version before saving again. Your local changes have been kept.",
            "conflict",
          );
        let draft = layoutSchema.parse(row.draft),
          published = layoutSchema.parse(row.published);
        if (command.kind === "save") draft = layoutSchema.parse(command.config);
        else {
          if (command.kind === "rollback") {
            const [revision] = await tx
              .select()
              .from(siteLayoutRevisions)
              .where(
                and(
                  eq(siteLayoutRevisions.id, command.revisionId),
                  eq(siteLayoutRevisions.pageKey, fallback.pageKey),
                ),
              );
            if (!revision)
              throw new LayoutError(
                "That revision is no longer available.",
                "notFound",
              );
            draft = layoutSchema.parse(revision.config);
          }
          await validatePublication(draft);
          published = draft;
          await tx.insert(siteLayoutRevisions).values({
            pageKey: fallback.pageKey,
            config: published,
            version: row.version + 1,
            actor: "Administrator",
            summary: command.summary,
          });
        }
        const [updated] = await tx
          .update(sitePageLayouts)
          .set({
            draft,
            published,
            version: row.version + 1,
            updatedAt: new Date(),
            ...(command.kind !== "save"
              ? {
                  publishedAt: new Date(),
                  publishedBy: "Administrator",
                  summary: command.summary,
                }
              : {}),
          })
          .where(eq(sitePageLayouts.pageKey, fallback.pageKey))
          .returning();
        return updated;
      });
    },
  };
}
export type LayoutStore = ReturnType<typeof createLayoutStore>;
