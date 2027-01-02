-- Custom SQL migration file, put your code below! --

-- Until now every room slept two people. The name of the room says it better.
UPDATE hotel_rates SET sleeps = CASE
  WHEN room_type ~* 'triple' THEN 3
  WHEN room_type ~* '(family|quad|four)' THEN 4
  ELSE 2
END;
--> statement-breakpoint
-- A booked hotel can have more than one kind of room now
UPDATE booking_stays SET room_lines = jsonb_build_array(jsonb_build_object(
  'roomType', room_type,
  'sleeps', CASE WHEN room_type ~* 'triple' THEN 3 WHEN room_type ~* '(family|quad|four)' THEN 4 ELSE 2 END,
  'mealPlan', meal_plan,
  'rooms', rooms,
  'extraBeds', extra_beds
));
--> statement-breakpoint
-- Saved quotes get the new shape, with the same content:
-- 1. Each hotel knows its own number of rooms, and each stop has a list of hotels.
-- 2. The places of a day become steps, together with the breakfast and the night.
DO $$
DECLARE
  quote record;
  day jsonb;
  steps jsonb;
  new_days jsonb;
  night_stops int[];
  i int;
BEGIN
  FOR quote IN SELECT * FROM quotes LOOP
    -- Where they sleep: {0,0,1} is two nights at the first stop and one at the second
    SELECT array_agg(ord - 1 ORDER BY ord, n) INTO night_stops
    FROM jsonb_array_elements(quote.stops) WITH ORDINALITY AS s(stop, ord),
      generate_series(1, (s.stop ->> 'nights')::int) AS n;

    new_days := '[]';
    i := 0;
    FOR day IN SELECT value FROM jsonb_array_elements(quote.days) LOOP
      steps := '[]';
      -- Breakfast only when every choice of the quote has it
      IF i > 0 AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(quote.options) AS o(opt)
        WHERE o.opt -> 'stays' -> night_stops[i] ->> 'mealPlan' = 'EP'
      ) THEN
        steps := steps || jsonb_build_object('kind', 'breakfast', 'time', NULL, 'text', 'Breakfast at the hotel', 'about', NULL);
      END IF;
      steps := steps || coalesce(
        (SELECT jsonb_agg(jsonb_build_object('kind', 'place', 'time', NULL, 'text', p.name, 'about', NULL) ORDER BY p.ord)
         FROM jsonb_array_elements_text(day -> 'places') WITH ORDINALITY AS p(name, ord)),
        '[]'
      );
      IF i < quote.nights THEN
        steps := steps || jsonb_build_object('kind', 'night', 'time', NULL,
          'text', 'Night in ' || (quote.stops -> night_stops[i + 1] ->> 'city'), 'about', NULL);
      ELSE
        steps := steps || jsonb_build_object('kind', 'drop', 'time', NULL, 'text', 'End of your tour', 'about', NULL);
      END IF;
      new_days := new_days || jsonb_build_array((day - 'places') || jsonb_build_object('steps', steps));
      i := i + 1;
    END LOOP;

    UPDATE quotes SET
      days = new_days,
      options = (
        SELECT jsonb_agg(o.opt || jsonb_build_object(
          'stays', (
            SELECT jsonb_agg(jsonb_build_array(s.stay || jsonb_build_object(
              'sleeps', CASE WHEN s.stay ->> 'roomType' ~* 'triple' THEN 3 WHEN s.stay ->> 'roomType' ~* '(family|quad|four)' THEN 4 ELSE 2 END,
              'rooms', quote.rooms,
              'extraBeds', quote.extra_beds
            )) ORDER BY s.ord)
            FROM jsonb_array_elements(o.opt -> 'stays') WITH ORDINALITY AS s(stay, ord)
          ),
          'refresh', CASE
            WHEN jsonb_typeof(o.opt -> 'refresh') = 'object' THEN (o.opt -> 'refresh') || jsonb_build_object(
              'sleeps', CASE WHEN o.opt -> 'refresh' ->> 'roomType' ~* 'triple' THEN 3 WHEN o.opt -> 'refresh' ->> 'roomType' ~* '(family|quad|four)' THEN 4 ELSE 2 END,
              'rooms', quote.refresh -> 'rooms',
              'extraBeds', 0
            )
            ELSE 'null'::jsonb
          END
        ) ORDER BY o.ord)
        FROM jsonb_array_elements(quote.options) WITH ORDINALITY AS o(opt, ord)
      )
    WHERE id = quote.id;
  END LOOP;
END $$;
