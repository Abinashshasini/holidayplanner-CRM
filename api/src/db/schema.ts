import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  QuoteDay,
  QuoteDocument,
  QuoteOption,
  QuoteRefresh,
  QuoteStop,
  QuoteVehicle,
} from '../modules/quotes/quotes.types';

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
    kmPerDay: integer('km_per_day').notNull().default(120), // the price covers this distance
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check('vehicles_seats_check', sql`${t.seats} > 0`),
    check('vehicles_price_per_day_check', sql`${t.pricePerDay} > 0`),
    check('vehicles_km_per_day_check', sql`${t.kmPerDay} > 0`),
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
    // The biggest discount a sales user may give, as a percent of the price before GST
    maxDiscountPercent: numeric('max_discount_percent', {
      precision: 5,
      scale: 2,
      mode: 'number',
    })
      .notNull()
      .default(5),
    quoteValidDays: integer('quote_valid_days').notNull().default(7),

    // Printed on every quote. In the lists, each line becomes one bullet.
    companyAddress: text('company_address').notNull().default(''),
    companyPhone: text('company_phone').notNull().default(''),
    companyEmail: text('company_email').notNull().default(''),
    companyWebsite: text('company_website').notNull().default(''),
    gstin: text('gstin').notNull().default(''),
    inclusions: text('inclusions').notNull().default(''),
    exclusions: text('exclusions').notNull().default(''),
    travelNotes: text('travel_notes').notNull().default(''),
    cancellationPolicy: text('cancellation_policy').notNull().default(''),
    paymentDetails: text('payment_details').notNull().default(''),
    // Other people a customer can call, one on each line: "Travel desk: +91 ..."
    contactNumbers: text('contact_numbers').notNull().default(''),
    // The QR code on the quote is made from this
    upiId: text('upi_id').notNull().default(''),
    // How much of the price a customer pays to confirm. 0 leaves it out of the quote.
    advancePercent: integer('advance_percent').notNull().default(20),
    ...timestamps,
  },
  (t) => [
    check('settings_single_row_check', sql`${t.id} = 1`),
    check(
      'settings_margin_percent_check',
      sql`${t.marginPercent} BETWEEN 0 AND 100`,
    ),
    check('settings_gst_percent_check', sql`${t.gstPercent} BETWEEN 0 AND 100`),
    check(
      'settings_max_discount_percent_check',
      sql`${t.maxDiscountPercent} BETWEEN 0 AND 100`,
    ),
    check('settings_quote_valid_days_check', sql`${t.quoteValidDays} BETWEEN 1 AND 90`),
  ],
);

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone').notNull(), // shown on the quote
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['admin', 'sales'] })
      .notNull()
      .default('sales'),
    avatarUrl: text('avatar_url'),
    address: text('address'),
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check('users_email_check', sql`${t.email} = lower(${t.email})`),
    check('users_phone_check', sql`${t.phone} ~ '^\\+[1-9][0-9]{7,14}$'`),
    check('users_role_check', sql`${t.role} IN ('admin', 'sales')`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('sessions_user_id_idx').on(t.userId)],
);

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    phone: text('phone').notNull().unique(),
    email: text('email'), // not unique: a family may share one
    ...timestamps,
  },
  (t) => [
    check('customers_email_check', sql`${t.email} = lower(${t.email})`),
    check('customers_phone_check', sql`${t.phone} ~ '^\\+[1-9][0-9]{7,14}$'`),
  ],
);

export const enquiryStatuses = [
  'new',
  'contacted',
  'quoted',
  'won',
  'lost',
] as const;
export const enquirySources = [
  'meta_ad',
  'website',
  'whatsapp',
  'referral',
  'other',
] as const;

export const enquiries = pgTable(
  'enquiries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id),
    assignedTo: uuid('assigned_to').references(() => users.id),
    status: text('status', { enum: enquiryStatuses }).notNull().default('new'),
    source: text('source', { enum: enquirySources }).notNull(),
    fromCity: text('from_city'),
    destination: text('destination'),
    startDate: date('start_date'),
    nights: integer('nights'),
    adults: integer('adults').notNull().default(1),
    childrenAges: integer('children_ages')
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    hotelStars: integer('hotel_stars'),
    budget: integer('budget'), // whole rupees
    note: text('note'),
    nextFollowUpAt: timestamp('next_follow_up_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('enquiries_customer_id_idx').on(t.customerId),
    index('enquiries_assigned_to_status_idx').on(t.assignedTo, t.status),
    check(
      'enquiries_status_check',
      sql`${t.status} IN ('new', 'contacted', 'quoted', 'won', 'lost')`,
    ),
    check(
      'enquiries_source_check',
      sql`${t.source} IN ('meta_ad', 'website', 'whatsapp', 'referral', 'other')`,
    ),
    check('enquiries_nights_check', sql`${t.nights} > 0`),
    check('enquiries_adults_check', sql`${t.adults} > 0`),
    check(
      'enquiries_children_ages_check',
      sql`0 <= ALL(${t.childrenAges}) AND 17 >= ALL(${t.childrenAges})`,
    ),
    check('enquiries_hotel_stars_check', sql`${t.hotelStars} BETWEEN 1 AND 5`),
    check('enquiries_budget_check', sql`${t.budget} > 0`),
  ],
);

export const quoteStatuses = ['draft', 'sent', 'accepted', 'rejected'] as const;

// Gives the next quote number. Every version of one quote shares its number.
export const quoteNumberSeq = pgSequence('quote_number_seq');

// A quote is a frozen document. It keeps its own copy of every name and price,
// so changing a hotel rate next month can never change a quote already sent.
export const quotes = pgTable(
  'quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    number: integer('number').notNull(),
    version: integer('version').notNull().default(1),
    status: text('status', { enum: quoteStatuses }).notNull().default('draft'),
    enquiryId: uuid('enquiry_id')
      .notNull()
      .references(() => enquiries.id),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),

    title: text('title').notNull(),
    message: text('message'),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    salesName: text('sales_name').notNull(),
    salesPhone: text('sales_phone').notNull(),

    startDate: date('start_date').notNull(),
    nights: integer('nights').notNull(),
    adults: integer('adults').notNull(),
    childrenAges: integer('children_ages')
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    rooms: integer('rooms').notNull(),
    extraBeds: integer('extra_beds').notNull().default(0),
    arrival: text('arrival'),
    departure: text('departure'),

    stops: jsonb('stops').$type<QuoteStop[]>().notNull(),
    refresh: jsonb('refresh').$type<QuoteRefresh>(),
    days: jsonb('days').$type<QuoteDay[]>().notNull(),
    vehicle: jsonb('vehicle').$type<QuoteVehicle>(),
    options: jsonb('options').$type<QuoteOption[]>().notNull(),
    document: jsonb('document').$type<QuoteDocument>().notNull(),

    marginPercent: numeric('margin_percent', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    gstPercent: numeric('gst_percent', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    validUntil: date('valid_until').notNull(),

    sentAt: timestamp('sent_at', { withTimezone: true }),
    decidedAt: timestamp('decided_at', { withTimezone: true }), // accepted or rejected
    acceptedOption: integer('accepted_option'), // 0 is the first option
    ...timestamps,
  },
  (t) => [
    unique().on(t.number, t.version),
    index('quotes_enquiry_id_idx').on(t.enquiryId),
    index('quotes_status_idx').on(t.status),
    // Only one version of a quote can be accepted
    uniqueIndex('quotes_one_accepted_key')
      .on(t.number)
      .where(sql`${t.status} = 'accepted'`),
    check(
      'quotes_status_check',
      sql`${t.status} IN ('draft', 'sent', 'accepted', 'rejected')`,
    ),
    check('quotes_nights_check', sql`${t.nights} > 0`),
    check('quotes_adults_check', sql`${t.adults} > 0`),
    check('quotes_rooms_check', sql`${t.rooms} > 0`),
    check('quotes_extra_beds_check', sql`${t.extraBeds} >= 0`),
    check(
      'quotes_accepted_option_check',
      sql`(${t.status} = 'accepted') = (${t.acceptedOption} IS NOT NULL)`,
    ),
  ],
);
