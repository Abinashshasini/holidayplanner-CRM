CREATE TABLE "booking_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"booking_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"method" text NOT NULL,
	"paid_on" date NOT NULL,
	"reference" text,
	"received_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_payments_amount_check" CHECK ("amount" > 0),
	CONSTRAINT "booking_payments_method_check" CHECK ("method" IN ('upi', 'bank', 'cash', 'card'))
);
--> statement-breakpoint
CREATE TABLE "booking_stays" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"booking_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"city_id" uuid NOT NULL,
	"city" text NOT NULL,
	"hotel_id" uuid NOT NULL,
	"hotel" text NOT NULL,
	"address" text,
	"phone" text,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"room_type" text NOT NULL,
	"meal_plan" text NOT NULL,
	"rooms" integer NOT NULL,
	"extra_beds" integer NOT NULL,
	"hotel_reference" text,
	"confirmed_at" timestamp with time zone,
	"voucher_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_stays_dates_check" CHECK ("check_out" >= "check_in")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"number" integer NOT NULL UNIQUE,
	"booked_on" date NOT NULL,
	"quote_number" integer NOT NULL UNIQUE,
	"quote_id" uuid NOT NULL UNIQUE,
	"option_index" integer NOT NULL,
	"guest_name" text NOT NULL,
	"confirmation_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "booking_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "voucher_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "next_booking_number" integer DEFAULT 33 NOT NULL;--> statement-breakpoint
CREATE INDEX "booking_payments_booking_id_idx" ON "booking_payments" ("booking_id");--> statement-breakpoint
CREATE INDEX "booking_stays_booking_id_idx" ON "booking_stays" ("booking_id");--> statement-breakpoint
ALTER TABLE "booking_payments" ADD CONSTRAINT "booking_payments_booking_id_bookings_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id");--> statement-breakpoint
ALTER TABLE "booking_payments" ADD CONSTRAINT "booking_payments_received_by_users_id_fkey" FOREIGN KEY ("received_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "booking_stays" ADD CONSTRAINT "booking_stays_booking_id_bookings_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_quote_id_quotes_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id");