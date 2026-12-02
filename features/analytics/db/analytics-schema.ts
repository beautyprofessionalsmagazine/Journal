import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
/** Anonymous page activations: no cookies, identities, IPs or query strings. */
export const pageVisits = pgTable(
  "journal_page_visits",
  {
    id: uuid("id").primaryKey(),
    path: text("path").notNull(),
    device: text("device").notNull(),
    activeMs: integer("active_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("journal_page_visits_date_idx").on(t.createdAt),
    index("journal_page_visits_path_idx").on(t.path, t.createdAt),
  ],
);
