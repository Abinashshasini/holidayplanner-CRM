CREATE TABLE "day_template_places" (
	"day_template_id" uuid,
	"place_id" uuid,
	"position" integer NOT NULL,
	CONSTRAINT "day_template_places_pkey" PRIMARY KEY("day_template_id","place_id")
);
--> statement-breakpoint
CREATE TABLE "day_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hotel_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"hotel_id" uuid NOT NULL,
	"room_type" text NOT NULL,
	"meal_plan" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"b2b_price" integer NOT NULL,
	"extra_bed_price" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hotel_rates_meal_plan_check" CHECK ("meal_plan" IN ('EP', 'CP', 'MAP', 'AP')),
	CONSTRAINT "hotel_rates_dates_check" CHECK ("end_date" >= "start_date"),
	CONSTRAINT "hotel_rates_b2b_price_check" CHECK ("b2b_price" > 0),
	CONSTRAINT "hotel_rates_extra_bed_price_check" CHECK ("extra_bed_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hotels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"city_id" uuid NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"maps_url" text,
	"phone" text,
	"stars" integer,
	"margin" integer DEFAULT 0 NOT NULL,
	"offers_refresh" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hotels_city_id_name_unique" UNIQUE("city_id","name"),
	CONSTRAINT "hotels_stars_check" CHECK ("stars" BETWEEN 1 AND 5),
	CONSTRAINT "hotels_margin_check" CHECK ("margin" >= 0)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"margin_percent" numeric(5,2) DEFAULT '10' NOT NULL,
	"gst_percent" numeric(5,2) DEFAULT '5' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_single_row_check" CHECK ("id" = 1),
	CONSTRAINT "settings_margin_percent_check" CHECK ("margin_percent" BETWEEN 0 AND 100),
	CONSTRAINT "settings_gst_percent_check" CHECK ("gst_percent" BETWEEN 0 AND 100)
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL UNIQUE,
	"seats" integer NOT NULL,
	"price_per_day" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_seats_check" CHECK ("seats" > 0),
	CONSTRAINT "vehicles_price_per_day_check" CHECK ("price_per_day" > 0)
);
--> statement-breakpoint
ALTER TABLE "cities" DROP CONSTRAINT "cities_name_key";--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "places" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "places" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "cities_name_lower_key" ON "cities" (lower("name"));--> statement-breakpoint
CREATE INDEX "day_template_places_place_id_idx" ON "day_template_places" ("place_id");--> statement-breakpoint
CREATE INDEX "hotel_rates_hotel_id_idx" ON "hotel_rates" ("hotel_id");--> statement-breakpoint
ALTER TABLE "day_template_places" ADD CONSTRAINT "day_template_places_day_template_id_day_templates_id_fkey" FOREIGN KEY ("day_template_id") REFERENCES "day_templates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "day_template_places" ADD CONSTRAINT "day_template_places_place_id_places_id_fkey" FOREIGN KEY ("place_id") REFERENCES "places"("id");--> statement-breakpoint
ALTER TABLE "hotel_rates" ADD CONSTRAINT "hotel_rates_hotel_id_hotels_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hotels"("id");--> statement-breakpoint
ALTER TABLE "hotels" ADD CONSTRAINT "hotels_city_id_cities_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id");