CREATE SEQUENCE "public"."quote_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"number" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"created_by" uuid NOT NULL,
	"title" text NOT NULL,
	"message" text,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"sales_name" text NOT NULL,
	"sales_phone" text NOT NULL,
	"start_date" date NOT NULL,
	"nights" integer NOT NULL,
	"adults" integer NOT NULL,
	"children_ages" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"rooms" integer NOT NULL,
	"extra_beds" integer DEFAULT 0 NOT NULL,
	"arrival" text,
	"departure" text,
	"stops" jsonb NOT NULL,
	"refresh" jsonb,
	"days" jsonb NOT NULL,
	"vehicle" jsonb,
	"options" jsonb NOT NULL,
	"document" jsonb NOT NULL,
	"margin_percent" numeric(5,2) NOT NULL,
	"gst_percent" numeric(5,2) NOT NULL,
	"valid_until" date NOT NULL,
	"sent_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"accepted_option" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_number_version_unique" UNIQUE("number","version"),
	CONSTRAINT "quotes_status_check" CHECK ("status" IN ('draft', 'sent', 'accepted', 'rejected')),
	CONSTRAINT "quotes_nights_check" CHECK ("nights" > 0),
	CONSTRAINT "quotes_adults_check" CHECK ("adults" > 0),
	CONSTRAINT "quotes_rooms_check" CHECK ("rooms" > 0),
	CONSTRAINT "quotes_extra_beds_check" CHECK ("extra_beds" >= 0),
	CONSTRAINT "quotes_accepted_option_check" CHECK (("status" = 'accepted') = ("accepted_option" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "max_discount_percent" numeric(5,2) DEFAULT '5' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "quote_valid_days" integer DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_address" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_phone" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_email" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_website" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "gstin" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "inclusions" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "exclusions" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "travel_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "cancellation_policy" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "payment_details" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "km_per_day" integer DEFAULT 120 NOT NULL;--> statement-breakpoint
CREATE INDEX "quotes_enquiry_id_idx" ON "quotes" ("enquiry_id");--> statement-breakpoint
CREATE INDEX "quotes_status_idx" ON "quotes" ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_one_accepted_key" ON "quotes" ("number") WHERE "status" = 'accepted';--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_enquiry_id_enquiries_id_fkey" FOREIGN KEY ("enquiry_id") REFERENCES "enquiries"("id");--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_max_discount_percent_check" CHECK ("max_discount_percent" BETWEEN 0 AND 100);--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_quote_valid_days_check" CHECK ("quote_valid_days" BETWEEN 1 AND 90);--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_km_per_day_check" CHECK ("km_per_day" > 0);