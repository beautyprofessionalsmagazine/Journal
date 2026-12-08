import { pgTable, uuid, jsonb, timestamp } from 'drizzle-orm/pg-core';
export const articlePreviews = pgTable('article_previews', { id:uuid('id').defaultRandom().primaryKey(), article:jsonb('article').notNull(), expiresAt:timestamp('expires_at',{withTimezone:true}).notNull() });
