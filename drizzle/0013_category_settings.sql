CREATE TABLE "journal_category_settings" (
	"name" text PRIMARY KEY NOT NULL,
	"color" text NOT NULL,
	"subcategories" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
