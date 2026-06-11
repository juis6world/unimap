CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"building_id" uuid NOT NULL,
	"floor_id" uuid NOT NULL,
	"code_id" text NOT NULL,
	"floor_number" integer NOT NULL,
	"label" text,
	"category" text,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"accessible" boolean,
	"primary_node_id" text,
	"panorama_s3_key" text,
	"panorama_mime" text,
	"panorama_bytes" integer,
	"panorama_sha256" text,
	"panorama_uploaded_at" timestamp with time zone,
	"search_haystack" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "path_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"building_code" text NOT NULL,
	"from_room_code" text NOT NULL,
	"to_room_code" text NOT NULL,
	"total_distance" text,
	"floors_traversed" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room_search_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"query" text NOT NULL,
	"building_code" text,
	"categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"result_count" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_building_id_buildings_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "path_history" ADD CONSTRAINT "path_history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_search_history" ADD CONSTRAINT "room_search_history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rooms_building_code_unique_idx" ON "rooms" USING btree ("building_id","code_id");--> statement-breakpoint
CREATE INDEX "rooms_floor_idx" ON "rooms" USING btree ("floor_id");--> statement-breakpoint
CREATE INDEX "rooms_category_idx" ON "rooms" USING btree ("category");--> statement-breakpoint
CREATE INDEX "rooms_building_floor_number_idx" ON "rooms" USING btree ("building_id","floor_number");--> statement-breakpoint
CREATE INDEX "path_history_user_created_at_idx" ON "path_history" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "room_search_history_user_created_at_idx" ON "room_search_history" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "rooms_search_haystack_trgm_idx" ON "rooms" USING gin ("search_haystack" gin_trgm_ops);