import { jsonb, pgTable, uuid } from "drizzle-orm/pg-core";
import type { WideCover } from "../lib/cover-image-settings";
import { articlesTable } from "./article-schema";

export const articleWideCovers = pgTable("article_wide_covers", {
  articleId: uuid("article_id")
    .primaryKey()
    .references(() => articlesTable.id, { onDelete: "cascade" }),
  cover: jsonb("cover").$type<WideCover>().notNull(),
});
