ALTER TABLE "quotes" DROP CONSTRAINT "quotes_rooms_check";--> statement-breakpoint
ALTER TABLE "quotes" DROP CONSTRAINT "quotes_extra_beds_check";--> statement-breakpoint
ALTER TABLE "quotes" DROP COLUMN "rooms";--> statement-breakpoint
ALTER TABLE "quotes" DROP COLUMN "extra_beds";--> statement-breakpoint
ALTER TABLE "booking_stays" DROP COLUMN "room_type";--> statement-breakpoint
ALTER TABLE "booking_stays" DROP COLUMN "meal_plan";--> statement-breakpoint
ALTER TABLE "booking_stays" DROP COLUMN "rooms";--> statement-breakpoint
ALTER TABLE "booking_stays" DROP COLUMN "extra_beds";--> statement-breakpoint
ALTER TABLE "booking_stays" ALTER COLUMN "room_lines" DROP DEFAULT;