CREATE TYPE "public"."event_scope" AS ENUM('global', 'personal');--> statement-breakpoint
CREATE TABLE "saved_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"building_code" text NOT NULL,
	"code_id" text NOT NULL,
	"floor_number" integer,
	"label" text,
	"category" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"building_code" text NOT NULL,
	"from_room_code" text NOT NULL,
	"to_room_code" text NOT NULL,
	"from_label" text,
	"to_label" text,
	"total_distance" text,
	"floors_traversed" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"scope" "event_scope" DEFAULT 'personal' NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_by_id" uuid,
	"building_code" text NOT NULL,
	"room_code_id" text NOT NULL,
	"floor_number" integer,
	"room_label" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"cover_s3_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_rooms" ADD CONSTRAINT "saved_rooms_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_routes" ADD CONSTRAINT "saved_routes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "saved_rooms_user_room_unique_idx" ON "saved_rooms" USING btree ("user_id","building_code","code_id");--> statement-breakpoint
CREATE INDEX "saved_rooms_user_created_at_idx" ON "saved_rooms" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "saved_routes_user_route_unique_idx" ON "saved_routes" USING btree ("user_id","building_code","from_room_code","to_room_code");--> statement-breakpoint
CREATE INDEX "saved_routes_user_created_at_idx" ON "saved_routes" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "events_starts_at_idx" ON "events" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "events_scope_published_idx" ON "events" USING btree ("scope","is_published");--> statement-breakpoint
CREATE INDEX "events_created_by_idx" ON "events" USING btree ("created_by_id");--> statement-breakpoint
CREATE INDEX "events_building_idx" ON "events" USING btree ("building_code");