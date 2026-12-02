import {
  date,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
/** New date-based issues coexist with legacy monthly editions and their URLs. */
export const magazineIssues = pgTable("magazine_issues", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  issuedOn: date("issued_on").notNull(),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
