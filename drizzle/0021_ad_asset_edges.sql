CREATE TABLE "ad_asset_edges" (
	"asset_id" uuid PRIMARY KEY NOT NULL,
	"edge_left" text,
	"edge_right" text
);
--> statement-breakpoint
ALTER TABLE "ad_asset_edges" ADD CONSTRAINT "ad_asset_edges_asset_id_ad_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ad_assets"("id") ON DELETE cascade ON UPDATE no action;