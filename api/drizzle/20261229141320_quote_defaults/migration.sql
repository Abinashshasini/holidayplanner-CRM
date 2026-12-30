-- Custom SQL migration file, put your code below! --

-- "Deluxe" and "deluxe" are the same room. Without lower(), both could have a
-- price for the same night, and a quote could pick the wrong one.
ALTER TABLE hotel_rates DROP CONSTRAINT hotel_rates_no_overlap;
--> statement-breakpoint
ALTER TABLE hotel_rates ADD CONSTRAINT hotel_rates_no_overlap
EXCLUDE USING gist (
  hotel_id WITH =,
  lower(room_type) WITH =,
  meal_plan WITH =,
  daterange(start_date, end_date, '[]') WITH &&
);
--> statement-breakpoint
-- Starting texts, taken from the quote document used until now. An admin can
-- change them in Settings. Bank details are not kept in code: add them there.
UPDATE settings SET
  company_address = 'Plot No. 2465/4680, Kunjapatna Sahi, Old Town, Bhubaneswar, Odisha 751010',
  company_phone = '+91 98611 51591',
  company_email = 'holidayplannertravel@gmail.com',
  company_website = 'holidayplanner.agency',
  gstin = '21CADPN7186D1ZU',
  inclusions = E'Welcome kit on arrival: flower bouquet, soft drinks, tissue paper and water bottle\nPick-up and drop at the railway station or airport\nPrivate vehicle for your family only, not shared\nDriver allowance, toll tax and parking\nHotel tax and GST',
  exclusions = E'Monument entry fees, boating and guide charges\nPersonal expenses, tips, insurance and laundry\nPorterage at hotels and airports\nLiquor, wine and telephone charges\nBirthday celebrations\nChristmas and New Year''s Eve meal supplement\nAir or train fare, and anything not listed as included',
  travel_notes = E'Hotel check-in and check-out follow the hotel''s own policy.\nThe vehicle is for the sightseeing and transfers in this plan. Extra use is charged separately.\nHotels and vehicles depend on availability at the time of booking.\nNandankanan Zoological Park, the Tribal Museum and the State Museum are closed on Mondays.',
  cancellation_policy = E'45 days before arrival: 40% of the package cost\n30 days before arrival: 45% of the package cost\n15 days before arrival: 60% of the package cost\n7 days before arrival: 100%, no refund\nCancellations must be sent to us in writing.'
WHERE id = 1;
