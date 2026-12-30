ALTER TABLE "settings" ADD COLUMN "contact_numbers" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "upi_id" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "advance_percent" integer DEFAULT 20 NOT NULL;