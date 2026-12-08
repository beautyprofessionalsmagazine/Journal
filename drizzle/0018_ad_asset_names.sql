CREATE TABLE "ad_asset_names" (
	"asset_id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ad_asset_names" ADD CONSTRAINT "ad_asset_names_asset_id_ad_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ad_assets"("id") ON DELETE no action ON UPDATE no action;