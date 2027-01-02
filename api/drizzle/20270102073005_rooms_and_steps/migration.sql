CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL UNIQUE,
	"plan" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_stays" ADD COLUMN "room_lines" jsonb DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE "hotel_rates" ADD COLUMN "sleeps" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "places" ADD COLUMN "about" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "arrival_time" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "departure_time" text;--> statement-breakpoint
ALTER TABLE "hotel_rates" ADD CONSTRAINT "hotel_rates_sleeps_check" CHECK ("sleeps" BETWEEN 1 AND 12);