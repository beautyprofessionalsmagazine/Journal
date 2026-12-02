import {
  pgTable,
  text,
  jsonb,
  integer,
  timestamp,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import type { SitePageLayout } from "../lib/registry";
export const sitePageLayouts = pgTable("site_page_layouts", {
  pageKey: text("page_key").primaryKey(),
  draft: jsonb("draft").$type<SitePageLayout>().notNull(),
  published: jsonb("published").$type<SitePageLayout>().notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  publishedBy: text("published_by"),
  summary: text("summary"),
});
export const siteLayoutRevisions = pgTable(
  "site_layout_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pageKey: text("page_key")
      .notNull()
      .references(() => sitePageLayouts.pageKey),
    config: jsonb("config").$type<SitePageLayout>().notNull(),
    version: integer("version").notNull(),
    actor: text("actor").notNull(),
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("site_layout_revision_page_idx").on(t.pageKey, t.createdAt)],
);

/** Named reusable layouts; publication audit revisions remain immutable and internal. */
export const siteLayoutPresets = pgTable("site_layout_presets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  pageKey: text("page_key").notNull(),
  config: jsonb("config").$type<SitePageLayout>().notNull(),
  createdAt: timestamp("created_at", {withTimezone:true}).defaultNow().notNull(),
});
