CREATE TABLE "article_previews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
