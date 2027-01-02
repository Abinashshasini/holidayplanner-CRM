import { and, asc, count, eq, gte, inArray, isNotNull, lt, notInArray, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  bookings,
  customers,
  dayTemplates,
  enquiries,
  enquirySources,
  enquiryStatuses,
  hotelRates,
  quotes,
  users,
  vehicles,
} from "../../db/schema";
import type { SessionUser } from "../auth/auth.service";
import { getSettings } from "../settings/settings.service";

const TIME_ZONE = "Asia/Kolkata";
const TREND_DAYS = 30;

// Postgres works out the days, so they start at midnight in India and not in London
const today = sql`(now() AT TIME ZONE ${sql.raw(`'${TIME_ZONE}'`)})::date`;
const indianDate = (column: unknown) =>
  sql<string>`to_char(${column} AT TIME ZONE ${sql.raw(`'${TIME_ZONE}'`)}, 'YYYY-MM-DD')`;
const startOf = (day: ReturnType<typeof sql>) =>
  sql`((${day})::timestamp AT TIME ZONE ${sql.raw(`'${TIME_ZONE}'`)})`;

const thisMonth = startOf(sql`date_trunc('month', ${today})`);
const lastMonth = startOf(sql`date_trunc('month', ${today}) - interval '1 month'`);
const tomorrow = startOf(sql`${today} + 1`);

const isOpen = notInArray(enquiries.status, ["won", "lost"]);
const isDueToday = and(isOpen, isNotNull(enquiries.nextFollowUpAt), lt(enquiries.nextFollowUpAt, tomorrow));

// Sales see their own work on Home. An admin sees the work of everybody.
const ownLeads = (user: SessionUser) => (user.role === "admin" ? undefined : eq(enquiries.assignedTo, user.id));
const ownQuotes = (user: SessionUser) =>
  user.role === "admin"
    ? undefined
    : inArray(quotes.enquiryId, db.select({ id: enquiries.id }).from(enquiries).where(ownLeads(user)));

async function countLeads(user: SessionUser) {
  const [row] = await db
    .select({
      thisMonth: sql<number>`count(*) FILTER (WHERE ${enquiries.createdAt} >= ${thisMonth})::int`,
      lastMonth: sql<number>`count(*) FILTER (WHERE ${enquiries.createdAt} >= ${lastMonth} AND ${enquiries.createdAt} < ${thisMonth})::int`,
    })
    .from(enquiries)
    .where(ownLeads(user));
  return row;
}

async function countByStatus() {
  const rows = await db
    .select({ status: enquiries.status, count: count() })
    .from(enquiries)
    .groupBy(enquiries.status);
  // A status without leads has no row, so every status is filled in here
  return enquiryStatuses.map((status) => ({
    status,
    count: rows.find((row) => row.status === status)?.count ?? 0,
  }));
}

async function countBySource() {
  const rows = await db
    .select({ source: enquiries.source, count: count() })
    .from(enquiries)
    .where(gte(enquiries.createdAt, startOf(sql`${today} - ${sql.raw(String(TREND_DAYS - 1))}`)))
    .groupBy(enquiries.source);
  return enquirySources
    .map((source) => ({ source, count: rows.find((row) => row.source === source)?.count ?? 0 }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}

// generate_series gives every day, so a day without leads is a 0 and not a gap
async function leadsPerDay() {
  const day = indianDate(enquiries.createdAt);
  const { rows } = await db.execute<{ date: string; count: number }>(sql`
    SELECT to_char(day, 'YYYY-MM-DD') AS date, count(${enquiries.id})::int AS count
    FROM generate_series(${today} - ${sql.raw(String(TREND_DAYS - 1))}, ${today}, interval '1 day') AS day
    LEFT JOIN ${enquiries} ON ${day} = to_char(day, 'YYYY-MM-DD')
    GROUP BY day
    ORDER BY day
  `);
  return rows;
}

async function followUpsToday(user: SessionUser) {
  const isMine = and(isDueToday, ownLeads(user));
  const items = await db
    .select({
      id: enquiries.id,
      customerId: enquiries.customerId,
      customerName: customers.name,
      customerPhone: customers.phone,
      destination: enquiries.destination,
      status: enquiries.status,
      nextFollowUpAt: enquiries.nextFollowUpAt,
      assignedToName: users.name,
    })
    .from(enquiries)
    .innerJoin(customers, eq(customers.id, enquiries.customerId))
    .leftJoin(users, eq(users.id, enquiries.assignedTo))
    .where(isMine)
    .orderBy(asc(enquiries.nextFollowUpAt), asc(enquiries.id))
    .limit(6);
  return { items, total: await db.$count(enquiries, isMine) };
}

// The total of the option the customer accepted
const acceptedTotal = sql`(${quotes.options} -> ${quotes.acceptedOption} -> 'price' ->> 'total')::bigint`;

// Version 1 is not waiting for an answer any more once version 2 was sent
const isReplaced = sql`EXISTS (
  SELECT 1 FROM quotes AS newer
  WHERE newer.number = ${quotes.number} AND newer.version > ${quotes.version} AND newer.status <> 'draft'
)`;

async function countQuotes(user: SessionUser) {
  const [row] = await db
    .select({
      waiting: sql<number>`count(*) FILTER (WHERE ${quotes.status} = 'sent' AND NOT ${isReplaced})::int`,
      drafts: sql<number>`count(*) FILTER (WHERE ${quotes.status} = 'draft')::int`,
      // float8 comes back as a number. A plain sum() of bigint would come back as text.
      wonCount: sql<number>`count(*) FILTER (WHERE ${quotes.status} = 'accepted' AND ${quotes.decidedAt} >= ${thisMonth})::int`,
      wonValue: sql<number>`coalesce(sum(${acceptedTotal}) FILTER (WHERE ${quotes.status} = 'accepted' AND ${quotes.decidedAt} >= ${thisMonth}), 0)::float8`,
    })
    .from(quotes)
    .where(ownQuotes(user));
  return row;
}

async function upcomingTrips(user: SessionUser) {
  return db
    .select({
      id: quotes.id,
      title: quotes.title,
      customerName: quotes.customerName,
      startDate: quotes.startDate,
      nights: quotes.nights,
      stops: quotes.stops,
      bookingId: bookings.id,
    })
    .from(quotes)
    .leftJoin(bookings, eq(bookings.quoteId, quotes.id))
    .where(and(eq(quotes.status, "accepted"), sql`${quotes.startDate} >= ${today}`, ownQuotes(user)))
    .orderBy(asc(quotes.startDate), asc(quotes.id))
    .limit(4);
}

// What must be filled in before the first quote can be made
async function getSetup() {
  const [rates, activeVehicles, templates, settings] = await Promise.all([
    db.$count(hotelRates),
    db.$count(vehicles, eq(vehicles.isActive, true)),
    db.$count(dayTemplates),
    getSettings(),
  ]);
  return {
    hotelRates: rates > 0,
    vehicles: activeVehicles > 0,
    dayTemplates: templates > 0,
    paymentDetails: settings.paymentDetails !== "",
  };
}

export async function getDashboard(user: SessionUser) {
  const [leads, byStatus, bySource, perDay, followUps, quoteCounts, trips, setup] = await Promise.all([
    countLeads(user),
    countByStatus(),
    countBySource(),
    leadsPerDay(),
    followUpsToday(user),
    countQuotes(user),
    upcomingTrips(user),
    getSetup(),
  ]);
  return { leads, byStatus, bySource, perDay, followUps, quotes: quoteCounts, trips, setup };
}
