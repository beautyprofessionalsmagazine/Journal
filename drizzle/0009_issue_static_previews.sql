CREATE TABLE "issue_previews" (
	"source_url" text PRIMARY KEY NOT NULL,
	"cover_url" text NOT NULL,
	"page_count" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
