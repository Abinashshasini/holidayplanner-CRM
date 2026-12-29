-- Custom SQL migration file, put your code below! --
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE hotel_rates ADD CONSTRAINT hotel_rates_no_overlap
EXCLUDE USING gist (
  hotel_id WITH =,
  room_type WITH =,
  meal_plan WITH =,
  daterange(start_date, end_date, '[]') WITH &&
);
--> statement-breakpoint
INSERT INTO settings (id) VALUES (1) ON CONFLICT DO NOTHING;
