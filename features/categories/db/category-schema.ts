import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
export const categorySettings = pgTable("journal_category_settings", {
  name: text("name").primaryKey(),
  color: text("color").notNull(),
  subcategories: jsonb("subcategories").$type<string[]>().notNull(),
  subcategoryColors: jsonb("subcategory_colors")
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
