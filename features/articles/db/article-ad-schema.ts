import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { articlesTable } from "./article-schema";

// Keep non-editorial controls separate so saving never changes article dates,
// views, bodies or publication state.
export const articleAdSettings = pgTable(
  "article_ad_settings",
  {
    articleId: uuid("article_id")
      .primaryKey()
      .references(() => articlesTable.id, { onDelete: "cascade" }),
    mode: text("mode").$type<"auto" | "manual">().notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [
    check("article_ad_mode", sql`${t.mode} in ('auto','manual')`),
    check("article_ad_count", sql`${t.count} >= 0`),
  ],
);
