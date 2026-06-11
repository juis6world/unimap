CREATE TYPE "public"."building_status" AS ENUM('draft', 'live');--> statement-breakpoint
CREATE TABLE "buildings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"status" "building_status" DEFAULT 'draft' NOT NULL,
	"finalized_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "floors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"building_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"name" text,
	"active_asset_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "map_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"floor_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"sha256" text NOT NULL,
	"s3_key" text NOT NULL,
	"mime" text NOT NULL,
	"bytes" integer NOT NULL,
	"nodes_count" integer NOT NULL,
	"edges_count" integer NOT NULL,
	"rooms_count" integer NOT NULL,
	"graph_json" jsonb NOT NULL,
	"uploaded_by_id" uuid,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "floors" ADD CONSTRAINT "floors_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "map_assets" ADD CONSTRAINT "map_assets_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "map_assets" ADD CONSTRAINT "map_assets_uploaded_by_id_users_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "buildings_code_unique_idx" ON "buildings" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "floors_building_number_unique_idx" ON "floors" USING btree ("building_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "map_assets_floor_version_unique_idx" ON "map_assets" USING btree ("floor_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "map_assets_floor_sha_unique_idx" ON "map_assets" USING btree ("floor_id","sha256");--> statement-breakpoint
CREATE INDEX "map_assets_floor_idx" ON "map_assets" USING btree ("floor_id");