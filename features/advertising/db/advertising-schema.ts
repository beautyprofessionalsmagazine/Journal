import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { CampaignInput } from "../lib/model";
export const adAssets = pgTable("ad_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: text("url").notNull(),
  fallbackUrl: text("fallback_url"),
  mime: text("mime").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  duration: integer("duration"),
  kind: text("kind").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
export const adAssetEdges = pgTable("ad_asset_edges", {
  assetId: uuid("asset_id").primaryKey().references(() => adAssets.id, { onDelete: "cascade" }),
  edgeLeft: text("edge_left"),
  edgeRight: text("edge_right"),
});
export const adAssetNames = pgTable("ad_asset_names", {
  assetId: uuid("asset_id").primaryKey().references(() => adAssets.id),
  name: text("name").notNull(),
});
export const adCampaigns = pgTable(
  "ad_campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    version: integer("version").notNull().default(1),
    state: text("state").notNull().default("draft"),
    data: jsonb("data").$type<CampaignInput>().notNull(),
    draft: jsonb("draft").$type<CampaignInput>(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("ad_campaigns_state").on(t.state)],
);
export const adAudit = pgTable("ad_audit", {
  id: uuid("id").primaryKey().defaultRandom(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => adCampaigns.id),
  action: text("action").notNull(),
  actor: text("actor").notNull().default("Administrator"),
  version: integer("version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
export const adEvents = pgTable(
  "ad_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pageView: uuid("page_view").notNull(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => adCampaigns.id),
    creativeId: uuid("creative_id").notNull(),
    slot: text("slot").notNull(),
    event: text("event").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ad_event_dedupe").on(
      t.pageView,
      t.creativeId,
      t.slot,
      t.event,
    ),
    index("ad_event_period").on(t.createdAt),
  ],
);
