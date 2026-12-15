CREATE TABLE "article_wide_covers" (
	"article_id" uuid PRIMARY KEY NOT NULL,
	"cover" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "article_wide_covers" ADD CONSTRAINT "article_wide_covers_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;