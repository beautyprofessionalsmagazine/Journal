import { pgTable, text, integer, timestamp } from 'drizzle-orm/pg-core';
export const issuePreviews = pgTable('issue_previews', {
 sourceUrl: text('source_url').primaryKey(),
 coverUrl: text('cover_url').notNull(),
 pageCount: integer('page_count').notNull(),
 width: integer('width').notNull(),
 height: integer('height').notNull(),
 createdAt: timestamp('created_at',{withTimezone:true}).notNull().defaultNow(),
});
