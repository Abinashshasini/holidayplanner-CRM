-- Custom SQL migration file, put your code below! --

-- Texts that were in the old Word quote but not yet in ours. Each one changes only
-- when nobody has edited it in Settings, so an admin's own words are never replaced.
-- replace(..., chr(13), '') because a browser saves each new line with an extra character.
UPDATE settings SET
  contact_numbers = E'Travel desk: +91 75389 31389\nReservations: +91 70083 45662\nBusiness head: +91 98536 70761'
WHERE id = 1 AND contact_numbers = '';
--> statement-breakpoint
UPDATE settings SET
  travel_notes = E'Hotel check-in and check-out follow the hotel''s own policy.\nThe vehicle is for the sightseeing and transfers in this plan.\nA change of route, or a second visit to a place, is charged by kilometre or hour. The rate depends on the vehicle.\nHotels and vehicles depend on availability at the time of booking.\nNandankanan Zoological Park, the Tribal Museum and the State Museum are closed on Mondays.'
WHERE id = 1 AND replace(travel_notes, chr(13), '') = E'Hotel check-in and check-out follow the hotel''s own policy.\nThe vehicle is for the sightseeing and transfers in this plan. Extra use is charged separately.\nHotels and vehicles depend on availability at the time of booking.\nNandankanan Zoological Park, the Tribal Museum and the State Museum are closed on Mondays.';
--> statement-breakpoint
UPDATE settings SET
  cancellation_policy = E'45 days before arrival: 40% of the package cost\n30 days before arrival: 45% of the package cost\n15 days before arrival: 60% of the package cost\n7 days before arrival: 100%, no refund\nPlease send a cancellation to us in writing. The charge counts from the day we receive it, whatever the reason.\nThe charge is taken from your booking amount.'
WHERE id = 1 AND replace(cancellation_policy, chr(13), '') = E'45 days before arrival: 40% of the package cost\n30 days before arrival: 45% of the package cost\n15 days before arrival: 60% of the package cost\n7 days before arrival: 100%, no refund\nCancellations must be sent to us in writing.';
