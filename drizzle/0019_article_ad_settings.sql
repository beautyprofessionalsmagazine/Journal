CREATE TABLE "article_ad_settings" (
	"article_id" uuid PRIMARY KEY NOT NULL,
	"mode" text NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "article_ad_mode" CHECK ("article_ad_settings"."mode" in ('auto','manual')),
	CONSTRAINT "article_ad_count" CHECK ("article_ad_settings"."count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "article_ad_settings" ADD CONSTRAINT "article_ad_settings_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Preserve existing explicit breaks as manual settings. Never rewrite article content.
INSERT INTO "article_ad_settings" ("article_id", "mode")
SELECT "id", 'manual' FROM "articles"
WHERE "content_json" @> '{"content":[{"type":"adBreak"}]}'::jsonb;
