CREATE TABLE "journal_page_visits" (
	"id" uuid PRIMARY KEY NOT NULL,
	"path" text NOT NULL,
	"device" text NOT NULL,
	"active_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "journal_page_visits_date_idx" ON "journal_page_visits" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "journal_page_visits_path_idx" ON "journal_page_visits" USING btree ("path","created_at");