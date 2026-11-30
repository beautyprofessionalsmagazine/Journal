CREATE TABLE "site_layout_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_key" text NOT NULL,
	"config" jsonb NOT NULL,
	"version" integer NOT NULL,
	"actor" text NOT NULL,
	"summary" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_page_layouts" (
	"page_key" text PRIMARY KEY NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"published_by" text,
	"summary" text
);
--> statement-breakpoint
ALTER TABLE "site_layout_revisions" ADD CONSTRAINT "site_layout_revisions_page_key_site_page_layouts_page_key_fk" FOREIGN KEY ("page_key") REFERENCES "public"."site_page_layouts"("page_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "site_layout_revision_page_idx" ON "site_layout_revisions" USING btree ("page_key","created_at");