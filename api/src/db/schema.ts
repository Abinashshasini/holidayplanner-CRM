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
  PackagePlan,
  QuoteDay,
  QuoteDocument,
  QuoteOption,
  QuoteRefresh,
  QuoteStop,
  QuoteVehicle,
  RoomLine,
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
    about: text('about'), // one short line for the customer, printed in the quote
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
    roomType: text('room_type').notNull(), // "Triple" or "Double, sea view"
    sleeps: integer('sleeps').notNull().default(2), // people, without an extra bed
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
    check('hotel_rates_sleeps_check', sql`${t.sleeps} BETWEEN 1 AND 12`),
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
    // The biggest discount a sales user may give, as a percent of the price before rounding up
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
    // Printed on the booking confirmation and on the hotel voucher, one point on each line
    bookingNotes: text('booking_notes').notNull().default(''),
    voucherNotes: text('voucher_notes').notNull().default(''),
    // The office wrote these numbers by hand before, so the CRM goes on from there
    nextBookingNumber: integer('next_booking_number').notNull().default(33),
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
    assignedAt: timestamp('assigned_at', { withTimezone: true }), // when an admin gave it to this person
    openedAt: timestamp('opened_at', { withTimezone: true }), // when this person first opened it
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
    arrival: text('arrival'), // where we pick them up
    arrivalTime: text('arrival_time'), // "14:00"
    departure: text('departure'),
    departureTime: text('departure_time'),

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
    check(
      'quotes_accepted_option_check',
      sql`(${t.status} = 'accepted') = (${t.acceptedOption} IS NOT NULL)`,
    ),
  ],
);

// A whole trip that worked well: the cities and the plan of every day. A new quote can start from it.
export const packages = pgTable('packages', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull().unique(),
  plan: jsonb('plan').$type<PackagePlan>().notNull(),
  ...timestamps,
});

export const paymentMethods = ['upi', 'bank', 'cash', 'card'] as const;

// A trip the customer said yes to. It belongs to the quote number and not to one version:
// when the trip changes later, the booking keeps its own number and its payments.
export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  number: integer('number').notNull().unique(), // printed as HP/26/033
  bookedOn: date('booked_on').notNull(),
  quoteNumber: integer('quote_number').notNull().unique(),
  // The version that was accepted. Its status says if the booking still stands.
  quoteId: uuid('quote_id')
    .notNull()
    .unique()
    .references(() => quotes.id),
  optionIndex: integer('option_index').notNull(), // which hotels they chose. 0 is the first option.
  guestName: text('guest_name').notNull(),
  confirmationSentAt: timestamp('confirmation_sent_at', { withTimezone: true }),
  ...timestamps,
});

// One row for each hotel of the trip, and one voucher for each row.
// It starts as a copy of the quote, but the hotel may still change when the quoted one is full.
export const bookingStays = pgTable(
  'booking_stays',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id),
    position: integer('position').notNull(),
    cityId: uuid('city_id').notNull(),
    city: text('city').notNull(),
    hotelId: uuid('hotel_id').notNull(),
    hotel: text('hotel').notNull(),
    address: text('address'),
    phone: text('phone'),
    checkIn: date('check_in').notNull(),
    checkOut: date('check_out').notNull(), // the same day for a room to freshen up
    roomLines: jsonb('room_lines').$type<RoomLine[]>().notNull(), // one for each room type in this hotel
    hotelReference: text('hotel_reference'), // the booking number the hotel gave us
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }), // the hotel said yes
    voucherSentAt: timestamp('voucher_sent_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('booking_stays_booking_id_idx').on(t.bookingId),
    check('booking_stays_dates_check', sql`${t.checkOut} >= ${t.checkIn}`),
  ],
);

// Who drives. A big group can have two cars, and then two drivers.
export const bookingDrivers = pgTable(
  'booking_drivers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    vehicle: text('vehicle').notNull(), // "20 seater Tempo Traveller, OD 02 AB 1234"
    sentAt: timestamp('sent_at', { withTimezone: true }), // empty again when the trip changes after it
    ...timestamps,
  },
  (t) => [index('booking_drivers_booking_id_idx').on(t.bookingId)],
);

export const bookingPayments = pgTable(
  'booking_payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id),
    amount: integer('amount').notNull(), // whole rupees
    method: text('method', { enum: paymentMethods }).notNull(),
    paidOn: date('paid_on').notNull(),
    reference: text('reference'), // UTR or receipt number
    receivedBy: uuid('received_by')
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index('booking_payments_booking_id_idx').on(t.bookingId),
    check('booking_payments_amount_check', sql`${t.amount} > 0`),
    check(
      'booking_payments_method_check',
      sql`${t.method} IN ('upi', 'bank', 'cash', 'card')`,
    ),
  ],
);
