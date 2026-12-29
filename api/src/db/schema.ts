import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const cities = pgTable(
  'cities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    ...timestamps,
  },
  (t) => [
    // "Puri" and "puri" count as the same city
    uniqueIndex('cities_name_lower_key').on(sql`lower(${t.name})`),
  ],
);

export const places = pgTable(
  'places',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id),
    name: text('name').notNull(),
    ...timestamps,
  },
  (t) => [unique().on(t.cityId, t.name)],
);

export const dayTemplates = pgTable('day_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description'),
  ...timestamps,
});

export const dayTemplatePlaces = pgTable(
  'day_template_places',
  {
    dayTemplateId: uuid('day_template_id')
      .notNull()
      .references(() => dayTemplates.id, { onDelete: 'cascade' }),
    placeId: uuid('place_id')
      .notNull()
      .references(() => places.id),
    position: integer('position').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.dayTemplateId, t.placeId] }),
    index('day_template_places_place_id_idx').on(t.placeId),
  ],
);

export const hotels = pgTable(
  'hotels',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id),
    name: text('name').notNull(),
    address: text('address'),
    mapsUrl: text('maps_url'),
    phone: text('phone'),
    stars: integer('stars'),
    margin: integer('margin').notNull().default(0), // rupees per room, per night
    offersRefresh: boolean('offers_refresh').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    unique().on(t.cityId, t.name),
    check('hotels_stars_check', sql`${t.stars} BETWEEN 1 AND 5`),
    check('hotels_margin_check', sql`${t.margin} >= 0`),
  ],
);

export const hotelRates = pgTable(
  'hotel_rates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    hotelId: uuid('hotel_id')
      .notNull()
      .references(() => hotels.id),
    roomType: text('room_type').notNull(),
    mealPlan: text('meal_plan', { enum: ['EP', 'CP', 'MAP', 'AP'] }).notNull(),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
    b2bPrice: integer('b2b_price').notNull(), // rupees per room, per night
    extraBedPrice: integer('extra_bed_price').notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index('hotel_rates_hotel_id_idx').on(t.hotelId),
    check(
      'hotel_rates_meal_plan_check',
      sql`${t.mealPlan} IN ('EP', 'CP', 'MAP', 'AP')`,
    ),
    check('hotel_rates_dates_check', sql`${t.endDate} >= ${t.startDate}`),
    check('hotel_rates_b2b_price_check', sql`${t.b2bPrice} > 0`),
    check('hotel_rates_extra_bed_price_check', sql`${t.extraBedPrice} >= 0`),
  ],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    seats: integer('seats').notNull(),
    pricePerDay: integer('price_per_day').notNull(), // includes toll and parking
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check('vehicles_seats_check', sql`${t.seats} > 0`),
    check('vehicles_price_per_day_check', sql`${t.pricePerDay} > 0`),
  ],
);

export const settings = pgTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    marginPercent: numeric('margin_percent', {
      precision: 5,
      scale: 2,
      mode: 'number',
    })
      .notNull()
      .default(10),
    gstPercent: numeric('gst_percent', {
      precision: 5,
      scale: 2,
      mode: 'number',
    })
      .notNull()
      .default(5),
    ...timestamps,
  },
  (t) => [
    check('settings_single_row_check', sql`${t.id} = 1`),
    check(
      'settings_margin_percent_check',
      sql`${t.marginPercent} BETWEEN 0 AND 100`,
    ),
    check('settings_gst_percent_check', sql`${t.gstPercent} BETWEEN 0 AND 100`),
  ],
);
