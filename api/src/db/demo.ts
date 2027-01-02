import { eq, inArray, like, notInArray, sql } from "drizzle-orm";
import { env } from "../config/env";
import type { SessionUser } from "../modules/auth/auth.service";
import { addPayment } from "../modules/bookings/bookings.service";
import { listDayTemplates } from "../modules/day-templates/day-templates.service";
import { addDays } from "../modules/quotes/quotes.pricing";
import { changeStatus, createQuote } from "../modules/quotes/quotes.service";
import { quoteInputSchema } from "../modules/quotes/quotes.validation";
import { db } from "./index";
import {
  bookingDrivers,
  bookingPayments,
  bookings,
  bookingStays,
  cities,
  customers,
  enquiries,
  type enquirySources,
  type enquiryStatuses,
  hotelRates,
  hotels,
  quotes,
  users,
  vehicles,
} from "./schema";

// Data to practise with, on top of the hotels and day templates from db:seed
//   npm run db:demo          adds it
//   npm run db:demo:remove   takes it away again
//
// Everything made up is marked, so it can be found and removed:
// - Room types and vehicles start with "Demo ". The room rates are NOT real prices.
// - Customers have a phone number that starts with +91 00000. No real phone has such
//   a number, so a test can never reach a stranger.
const DEMO_PHONE = "+9100000";
const DEMO_NAME = "Demo ";

const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

type DemoLead = {
  name: string;
  from: string;
  destination: string;
  source: (typeof enquirySources)[number];
  status: (typeof enquiryStatuses)[number];
  tripIn: number; // days from today
  nights: number;
  adults: number;
  children?: number[];
  stars: number;
  budget: number;
  daysAgo: number; // when the enquiry came in
  callIn?: number; // hours from now. A minus means the call is late.
  note?: string;
  quote?: "draft" | "sent" | "accepted" | "rejected";
};

const leads: DemoLead[] = [
  { name: "Priya Nair", from: "Kochi", destination: "Puri and Konark", source: "website", status: "new", tripIn: 24, nights: 3, adults: 2, stars: 3, budget: 28000, daysAgo: 0, callIn: 1, note: "Wants a hotel near the beach." },
  { name: "Rahul Verma", from: "Delhi", destination: "Puri and Bhubaneswar", source: "whatsapp", status: "new", tripIn: 31, nights: 4, adults: 2, children: [7], stars: 3, budget: 38000, daysAgo: 0, callIn: -2 },
  { name: "Sneha Banerjee", from: "Kolkata", destination: "Puri", source: "website", status: "new", tripIn: 18, nights: 2, adults: 4, stars: 3, budget: 30000, daysAgo: 1, callIn: 26 },
  { name: "Amit Patel", from: "Ahmedabad", destination: "Puri, Konark and Chilika", source: "meta_ad", status: "new", tripIn: 45, nights: 5, adults: 6, children: [4, 13], stars: 4, budget: 110000, daysAgo: 1, note: "Two families travelling together." },
  { name: "Kavita Rao", from: "Hyderabad", destination: "Bhubaneswar and Puri", source: "referral", status: "contacted", tripIn: 27, nights: 4, adults: 2, children: [12], stars: 3, budget: 42000, daysAgo: 3, callIn: -5, note: "Asked for a vegetarian breakfast." },
  { name: "Deepak Mishra", from: "Ranchi", destination: "Puri", source: "whatsapp", status: "contacted", tripIn: 12, nights: 2, adults: 2, stars: 3, budget: 18000, daysAgo: 4, callIn: 3, quote: "draft" },
  { name: "Ananya Sen", from: "Kolkata", destination: "Chilika and Puri", source: "website", status: "contacted", tripIn: 38, nights: 3, adults: 3, stars: 3, budget: 35000, daysAgo: 6, callIn: 48 },
  { name: "Vikram Singh", from: "Jaipur", destination: "Puri and Bhubaneswar", source: "website", status: "quoted", tripIn: 21, nights: 4, adults: 2, stars: 4, budget: 60000, daysAgo: 8, callIn: 2, quote: "sent" },
  { name: "Meera Iyer", from: "Chennai", destination: "Puri and Bhubaneswar", source: "referral", status: "quoted", tripIn: 34, nights: 5, adults: 4, children: [9], stars: 3, budget: 75000, daysAgo: 9, callIn: 24, quote: "sent" },
  { name: "Sanjay Gupta", from: "Lucknow", destination: "Puri", source: "meta_ad", status: "quoted", tripIn: 16, nights: 3, adults: 2, stars: 3, budget: 26000, daysAgo: 11, quote: "rejected", note: "Said the price is too high. Make a new version with a discount." },
  { name: "Ritu Das", from: "Guwahati", destination: "Puri and Bhubaneswar", source: "whatsapp", status: "won", tripIn: 9, nights: 4, adults: 2, children: [5], stars: 3, budget: 45000, daysAgo: 14, quote: "accepted" },
  { name: "Arjun Reddy", from: "Bengaluru", destination: "Puri and Bhubaneswar", source: "website", status: "won", tripIn: 15, nights: 5, adults: 4, stars: 4, budget: 120000, daysAgo: 17, quote: "accepted" },
  { name: "Neha Kulkarni", from: "Pune", destination: "Gangasagar", source: "website", status: "lost", tripIn: 15, nights: 2, adults: 5, stars: 3, budget: 40000, daysAgo: 20, note: "Booked with someone else." },
  { name: "Manoj Tiwari", from: "Varanasi", destination: "Puri", source: "other", status: "lost", tripIn: 5, nights: 2, adults: 8, stars: 3, budget: 50000, daysAgo: 25, note: "Postponed to next year." },
];

const priceByStars: Record<number, number> = { 1: 1000, 2: 1400, 3: 2200, 4: 4500, 5: 8000 };
const mealExtra = { CP: 0, MAP: 900 } as const;

// One year of prices. The nights from 20 December to 5 January cost more.
function yearOfSeasons() {
  const last = addDays(today, 365);
  const seasons: { startDate: string; endDate: string; isPeak: boolean }[] = [];
  for (let day = addDays(today, -30); day <= last; day = addDays(day, 1)) {
    const monthDay = day.slice(5);
    const isPeak = monthDay >= "12-20" || monthDay <= "01-05";
    const current = seasons[seasons.length - 1];
    if (current?.isPeak === isPeak) current.endDate = day;
    else seasons.push({ startDate: day, endDate: day, isPeak });
  }
  return seasons;
}

// Only hotels without any rate get one, so your real rates are never touched
async function addRates() {
  const withRates = db.select({ id: hotelRates.hotelId }).from(hotelRates);
  const rows = await db.select().from(hotels).where(notInArray(hotels.id, withRates)).orderBy(hotels.name);
  if (rows.length === 0) return 0;

  const seasons = yearOfSeasons();
  await db.insert(hotelRates).values(
    rows.flatMap((hotel, i) =>
      (["CP", "MAP"] as const).flatMap((mealPlan) =>
        seasons.map(({ startDate, endDate, isPeak }) => ({
          hotelId: hotel.id,
          roomType: `${DEMO_NAME}Deluxe`,
          mealPlan,
          startDate,
          endDate,
          // A small difference for each hotel, so you can compare options
          b2bPrice: priceByStars[hotel.stars ?? 3] + (i % 5) * 150 + mealExtra[mealPlan] + (isPeak ? 900 : 0),
          extraBedPrice: 600,
        })),
      ),
    ),
  );
  return rows.length;
}

// The cheapest breakfast room in a city that covers the whole trip
async function findRoom(cityId: string, stars: number, startDate: string, endDate: string) {
  const [room] = await db
    .select({ hotelId: hotels.id, roomType: hotelRates.roomType })
    .from(hotelRates)
    .innerJoin(hotels, eq(hotels.id, hotelRates.hotelId))
    .where(
      sql`${hotels.cityId} = ${cityId} AND ${hotels.stars} = ${stars} AND ${hotels.isActive}
        AND ${hotelRates.mealPlan} = 'CP' AND ${hotelRates.startDate} <= ${startDate} AND ${hotelRates.endDate} >= ${endDate}`,
    )
    .orderBy(hotelRates.b2bPrice, hotels.name)
    .limit(1);
  return room;
}

type Setup = {
  cityIds: Map<string, string>;
  vehicleIds: { small: string; big: string };
  templates: Awaited<ReturnType<typeof listDayTemplates>>;
};

// Goes through the same service as the real screen, so the prices are real calculations
async function addQuote(lead: DemoLead, enquiryId: string, user: SessionUser, setup: Setup) {
  const puri = setup.cityIds.get("puri");
  const bhubaneswar = setup.cityIds.get("bhubaneswar");
  if (!puri || !bhubaneswar) return false;

  const startDate = addDays(today, lead.tripIn);
  const endDate = addDays(startDate, lead.nights);
  const puriNights = Math.ceil(lead.nights / 2);
  const stops =
    lead.destination === "Puri"
      ? [{ cityId: puri, nights: lead.nights }]
      : [
          { cityId: puri, nights: puriNights },
          { cityId: bhubaneswar, nights: lead.nights - puriNights },
        ];

  const children = lead.children ?? [];
  const beds = { rooms: Math.ceil(lead.adults / 2), extraBeds: children.filter((age) => age >= 12).length };
  const options = [];
  for (const stars of [3, 4]) {
    const rooms = await Promise.all(stops.map((stop) => findRoom(stop.cityId, stars, startDate, endDate)));
    if (rooms.every((room) => room !== undefined)) {
      options.push({ name: `${stars} star`, stays: rooms.map((room) => [{ ...room, ...beds, mealPlan: "CP" }]), discount: 0 });
    }
  }
  if (options.length === 0) return false; // no rates for these dates

  const people = lead.adults + children.length;
  const quote = await createQuote(
    quoteInputSchema.parse({
      enquiryId,
      title: `${lead.destination} tour`,
      startDate,
      validUntil: addDays(today, 7),
      adults: lead.adults,
      childrenAges: children,
      stops,
      days: Array.from({ length: lead.nights + 1 }, (_, day) => {
        const template = setup.templates[day % Math.max(1, setup.templates.length)];
        return {
          title: template?.title ?? `Day ${day + 1}`,
          description: template?.description ?? null,
          steps: template?.places.map((place) => ({ kind: "place", text: place.name })) ?? [],
        };
      }),
      vehicle: {
        vehicleId: people > 4 ? setup.vehicleIds.big : setup.vehicleIds.small,
        count: 1,
        days: lead.nights + 1,
      },
      options,
    }),
    user,
  );

  if (lead.quote !== "draft") await changeStatus(quote.id, { status: "sent" });
  if (lead.quote === "accepted") {
    const acceptedOption = lead.stars === 4 ? options.length - 1 : 0;
    const accepted = await changeStatus(quote.id, { status: "accepted", acceptedOption });
    const amount = Math.round(accepted.options[acceptedOption].price.total / 5); // a 20% advance
    await addPayment(accepted.bookingId!, { amount, method: "upi", paidOn: today, reference: null }, user);
  }
  if (lead.quote === "rejected") await changeStatus(quote.id, { status: "rejected" });
  return true;
}

async function addVehicles() {
  // 4,000 rupees for 120 km is your real package price, so this one stays when the demo data goes
  await db
    .insert(vehicles)
    .values({ name: "Innova Crysta", seats: 7, pricePerDay: 4000, kmPerDay: 120 })
    .onConflictDoNothing();
  const [big] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.name, "Innova Crysta"));
  const [small] = await db
    .insert(vehicles)
    .values({ name: `${DEMO_NAME}Swift Dzire`, seats: 4, pricePerDay: 2300, kmPerDay: 120 })
    .returning({ id: vehicles.id });
  return { small: small.id, big: big.id };
}

async function addDemo() {
  if ((await db.$count(customers, like(customers.phone, `${DEMO_PHONE}%`))) > 0) {
    console.log("The demo data is already here. To start again, run: npm run db:demo:remove");
    return;
  }
  const team = await db.select().from(users).where(eq(users.isActive, true)).orderBy(users.createdAt);
  const admin = team.find((user) => user.role === "admin");
  if (!admin) throw new Error("Create your admin first: npm run db:create-admin");
  if ((await db.$count(hotels)) === 0) throw new Error("Add your hotels first: npm run db:seed");

  const hotelCount = await addRates();
  const vehicleIds = await addVehicles();
  const cityRows = await db.select({ id: cities.id, name: cities.name }).from(cities);
  const cityIds = new Map(cityRows.map((city) => [city.name.toLowerCase(), city.id]));
  const templates = await listDayTemplates();
  let quoteCount = 0;

  for (const [i, lead] of leads.entries()) {
    const [customer] = await db
      .insert(customers)
      .values({ name: lead.name, phone: DEMO_PHONE + String(i + 1).padStart(5, "0") })
      .returning();
    const [enquiry] = await db
      .insert(enquiries)
      .values({
        customerId: customer.id,
        assignedTo: lead.status === "new" ? null : team[i % team.length].id,
        status: lead.status,
        source: lead.source,
        fromCity: lead.from,
        destination: lead.destination,
        startDate: addDays(today, lead.tripIn),
        nights: lead.nights,
        adults: lead.adults,
        childrenAges: lead.children ?? [],
        hotelStars: lead.stars,
        budget: lead.budget,
        note: lead.note,
        nextFollowUpAt: lead.callIn === undefined ? null : new Date(Date.now() + lead.callIn * 3_600_000),
        createdAt: new Date(Date.now() - lead.daysAgo * 86_400_000),
      })
      .returning();
    if (lead.quote && (await addQuote(lead, enquiry.id, admin, { cityIds, vehicleIds, templates }))) quoteCount++;
  }

  console.log(`Added ${leads.length} customers with an enquiry, and ${quoteCount} quotes.`);
  console.log(`Added demo room rates to ${hotelCount} hotels. These are not real prices.`);
}

async function removeDemo() {
  const counts = await db.transaction(async (tx) => {
    const isDemoCustomer = like(customers.phone, `${DEMO_PHONE}%`);
    const demoCustomers = tx.select({ id: customers.id }).from(customers).where(isDemoCustomer);
    const demoEnquiries = tx
      .select({ id: enquiries.id })
      .from(enquiries)
      .where(inArray(enquiries.customerId, demoCustomers));

    const demoQuotes = tx.select({ id: quotes.id }).from(quotes).where(inArray(quotes.enquiryId, demoEnquiries));
    const demoBookings = tx.select({ id: bookings.id }).from(bookings).where(inArray(bookings.quoteId, demoQuotes));

    // Children first: Postgres refuses to delete a row that something still points to
    await tx.delete(bookingPayments).where(inArray(bookingPayments.bookingId, demoBookings));
    await tx.delete(bookingDrivers).where(inArray(bookingDrivers.bookingId, demoBookings));
    await tx.delete(bookingStays).where(inArray(bookingStays.bookingId, demoBookings));
    await tx.delete(bookings).where(inArray(bookings.quoteId, demoQuotes));
    const goneQuotes = await tx
      .delete(quotes)
      .where(inArray(quotes.enquiryId, demoEnquiries))
      .returning({ id: quotes.id });
    await tx.delete(enquiries).where(inArray(enquiries.customerId, demoCustomers));
    const goneCustomers = await tx.delete(customers).where(isDemoCustomer).returning({ id: customers.id });
    const goneRates = await tx
      .delete(hotelRates)
      .where(like(hotelRates.roomType, `${DEMO_NAME}%`))
      .returning({ id: hotelRates.id });
    await tx.delete(vehicles).where(like(vehicles.name, `${DEMO_NAME}%`));

    // No quotes left? Then your first real quote is HP-0001 again
    if ((await tx.$count(quotes)) === 0) await tx.execute(sql`ALTER SEQUENCE quote_number_seq RESTART WITH 1`);
    return { customers: goneCustomers.length, quotes: goneQuotes.length, rates: goneRates.length };
  });
  console.log(
    `Removed ${counts.customers} demo customers, ${counts.quotes} of their quotes and ${counts.rates} demo rates. Your own data is still here.`,
  );
}

async function main() {
  if (env.NODE_ENV === "production") throw new Error("Demo data is only for your own computer");
  await (process.argv[2] === "remove" ? removeDemo() : addDemo());
}

main()
  .catch((err) => {
    console.error(err.cause ?? err);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
