import { and, asc, desc, eq, getColumns, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "../../db";
import { bookingDrivers, bookingPayments, bookings, bookingStays, enquiries, hotels, quotes, settings, users } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import { toOffset } from "../../shared/pagination";
import type { SessionUser } from "../auth/auth.service";
import { escapeLike } from "../customers/customers.service";
import type { RoomLine } from "../quotes/quotes.types";
import { getSettings } from "../settings/settings.service";
import { matchStays, plannedStays, type PlannedStay } from "./bookings.stays";
import type { DriverInput, ListBookingsQuery, PaymentInput, SentInput, StayInput } from "./bookings.validation";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

// What the customer pays for the option they chose
const total = sql<number>`(${quotes.options} -> ${bookings.optionIndex} -> 'price' ->> 'total')::float8`;
const paid = sql<number>`(SELECT coalesce(sum(p.amount), 0) FROM booking_payments p WHERE p.booking_id = ${bookings.id})::float8`;
const countStays = (condition: string) =>
  sql<number>`(SELECT count(*) FROM booking_stays s WHERE s.booking_id = ${bookings.id} ${sql.raw(condition)})::int`;

// The trip has a car, but a driver is missing or does not have the newest plan
const needsDriver = sql<boolean>`(${quotes.vehicle} IS NOT NULL AND (
  NOT EXISTS (SELECT 1 FROM booking_drivers d WHERE d.booking_id = ${bookings.id})
  OR EXISTS (SELECT 1 FROM booking_drivers d WHERE d.booking_id = ${bookings.id} AND d.sent_at IS NULL)
))`;

// The plan changed, so what the driver has on the phone is old
const askDriverAgain = (tx: Transaction, bookingId: string) =>
  tx.update(bookingDrivers).set({ sentAt: null }).where(eq(bookingDrivers.bookingId, bookingId));

// ---- Opening a booking

// The update locks the row, so two bookings at the same moment never get the same number.
// If someone sets the number back in Settings, we still go on after the highest one.
async function takeNumber(tx: Transaction) {
  const [row] = await tx
    .update(settings)
    .set({
      nextBookingNumber: sql`greatest(${settings.nextBookingNumber}, (SELECT coalesce(max(number), 0) + 1 FROM bookings)) + 1`,
    })
    .returning({ next: settings.nextBookingNumber });
  return row.next - 1;
}

async function addContact(tx: Transaction, stays: PlannedStay[]) {
  const ids = [...new Set(stays.map((stay) => stay.hotelId))];
  const rows = await tx
    .select({ id: hotels.id, address: hotels.address, phone: hotels.phone })
    .from(hotels)
    .where(inArray(hotels.id, ids));
  const contacts = new Map(rows.map(({ id, ...contact }) => [id, contact]));
  return stays.map((stay) => ({ ...stay, address: null, phone: null, ...contacts.get(stay.hotelId) }));
}

// Runs when a customer says yes. Saying yes to a newer version moves the same booking to it.
export async function openBooking(tx: Transaction, quoteId: string) {
  const [quote] = await tx.select().from(quotes).where(eq(quotes.id, quoteId));
  if (!quote) throw new NotFoundError("Quote");
  if (quote.status !== "accepted") {
    throw new AppError(409, "NOT_ACCEPTED", "The customer must say yes to the quote first");
  }
  const optionIndex = quote.acceptedOption!; // the database makes sure an accepted quote has one
  const planned = plannedStays(quote, optionIndex);
  const [booking] = await tx.select().from(bookings).where(eq(bookings.quoteNumber, quote.number)).for("update");

  if (!booking) {
    const [created] = await tx
      .insert(bookings)
      .values({
        number: await takeNumber(tx),
        bookedOn: today(),
        quoteNumber: quote.number,
        quoteId,
        optionIndex,
        guestName: quote.customerName,
      })
      .returning({ id: bookings.id });
    const rows = await addContact(tx, planned);
    await tx.insert(bookingStays).values(rows.map((stay, position) => ({ ...stay, position, bookingId: created.id })));
    return created.id;
  }
  if (booking.quoteId === quoteId && booking.optionIndex === optionIndex) return booking.id;

  const [oldQuote] = await tx.select().from(quotes).where(eq(quotes.id, booking.quoteId));
  const oldRows = await tx
    .select()
    .from(bookingStays)
    .where(eq(bookingStays.bookingId, booking.id))
    .orderBy(asc(bookingStays.position));
  const matches = matchStays(plannedStays(oldQuote, booking.optionIndex), planned);

  const kept = matches.map((index) => oldRows[index]?.id).filter((id) => id !== undefined);
  for (const row of oldRows) {
    if (!kept.includes(row.id)) await tx.delete(bookingStays).where(eq(bookingStays.id, row.id));
  }
  const rows = await addContact(tx, planned);
  for (const [position, stay] of rows.entries()) {
    const old = oldRows[matches[position]];
    if (old) await tx.update(bookingStays).set({ position }).where(eq(bookingStays.id, old.id));
    else await tx.insert(bookingStays).values({ ...stay, position, bookingId: booking.id });
  }
  await tx.update(bookings).set({ quoteId, optionIndex, confirmationSentAt: null }).where(eq(bookings.id, booking.id));
  await askDriverAgain(tx, booking.id);
  return booking.id;
}

// For quotes that were accepted before the CRM had bookings
export async function openBookingFor(quoteId: string) {
  return getBooking(await db.transaction((tx) => openBooking(tx, quoteId)));
}

// ---- Reading

const lastDay = sql`${quotes.startDate} + ${quotes.nights}`;
function showFilter(show: ListBookingsQuery["show"]) {
  if (show === "cancelled") return sql`${quotes.status} <> 'accepted'`;
  return and(
    eq(quotes.status, "accepted"),
    show === "upcoming" ? sql`${lastDay} >= ${today()}::date` : sql`${lastDay} < ${today()}::date`,
  );
}

function searchFilter(search?: string) {
  if (!search) return undefined;
  // "HP/26/033", "33" and "033" all find booking 33
  const number = /^(?:hp\/\d\d\/)?0*(\d{1,6})$/i.exec(search)?.[1];
  const like = `%${escapeLike(search)}%`;
  return or(
    ilike(quotes.customerName, like),
    ilike(bookings.guestName, like),
    number ? eq(bookings.number, Number(number)) : undefined,
  );
}

export async function listBookings(query: ListBookingsQuery) {
  const filter = and(
    showFilter(query.show),
    searchFilter(query.search),
    query.assignedTo
      ? inArray(
          quotes.enquiryId,
          db
            .select({ id: enquiries.id })
            .from(enquiries)
            .where(eq(enquiries.assignedTo, query.assignedTo)),
        )
      : undefined,
  );
  const items = await db
    .select({
      id: bookings.id,
      number: bookings.number,
      bookedOn: bookings.bookedOn,
      guestName: bookings.guestName,
      confirmationSentAt: bookings.confirmationSentAt,
      status: quotes.status,
      customerPhone: quotes.customerPhone,
      title: quotes.title,
      startDate: quotes.startDate,
      nights: quotes.nights,
      stops: quotes.stops,
      total,
      paid,
      stayCount: countStays(""),
      confirmedCount: countStays("AND s.confirmed_at IS NOT NULL"),
      sentCount: countStays("AND s.voucher_sent_at IS NOT NULL"),
      needsDriver,
    })
    .from(bookings)
    .innerJoin(quotes, eq(quotes.id, bookings.quoteId))
    .where(filter)
    // The next trip first. Old trips: the latest first.
    .orderBy(query.show === "upcoming" ? asc(quotes.startDate) : desc(quotes.startDate), desc(bookings.number))
    .limit(query.limit)
    .offset(toOffset(query));
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookings)
    .innerJoin(quotes, eq(quotes.id, bookings.quoteId))
    .where(filter);
  return { items, page: query.page, limit: query.limit, total: row.count };
}

export async function getBooking(id: string) {
  // Only the columns a sales user may see: no cost and no margin
  const [row] = await db
    .select({
      ...getColumns(bookings),
      status: quotes.status,
      quoteVersion: quotes.version,
      enquiryId: quotes.enquiryId,
      customerId: enquiries.customerId,
      customerName: quotes.customerName,
      customerPhone: quotes.customerPhone,
      salesName: quotes.salesName,
      salesPhone: quotes.salesPhone,
      title: quotes.title,
      startDate: quotes.startDate,
      nights: quotes.nights,
      adults: quotes.adults,
      childrenAges: quotes.childrenAges,
      arrival: quotes.arrival,
      arrivalTime: quotes.arrivalTime,
      departure: quotes.departure,
      departureTime: quotes.departureTime,
      stops: quotes.stops,
      days: quotes.days,
      vehicle: quotes.vehicle,
      needsDriver,
      document: quotes.document,
      total,
    })
    .from(bookings)
    .innerJoin(quotes, eq(quotes.id, bookings.quoteId))
    .innerJoin(enquiries, eq(enquiries.id, quotes.enquiryId))
    .where(eq(bookings.id, id));
  if (!row) throw new NotFoundError("Booking");

  const [stays, drivers, payments, texts] = await Promise.all([
    db.select().from(bookingStays).where(eq(bookingStays.bookingId, id)).orderBy(asc(bookingStays.position)),
    db
      .select({
        id: bookingDrivers.id,
        name: bookingDrivers.name,
        phone: bookingDrivers.phone,
        vehicle: bookingDrivers.vehicle,
        sentAt: bookingDrivers.sentAt,
      })
      .from(bookingDrivers)
      .where(eq(bookingDrivers.bookingId, id))
      .orderBy(asc(bookingDrivers.createdAt)),
    db
      .select({
        id: bookingPayments.id,
        amount: bookingPayments.amount,
        method: bookingPayments.method,
        paidOn: bookingPayments.paidOn,
        reference: bookingPayments.reference,
        receivedByName: users.name,
      })
      .from(bookingPayments)
      .innerJoin(users, eq(users.id, bookingPayments.receivedBy))
      .where(eq(bookingPayments.bookingId, id))
      .orderBy(asc(bookingPayments.paidOn), asc(bookingPayments.createdAt)),
    getSettings(),
  ]);
  const { vehicle, ...booking } = row;
  return {
    ...booking,
    vehicle: vehicle && { name: vehicle.name, count: vehicle.count, days: vehicle.days, kmPerDay: vehicle.kmPerDay },
    stays,
    drivers,
    payments,
    paid: payments.reduce((sum, payment) => sum + payment.amount, 0),
    bookingNotes: texts.bookingNotes,
    voucherNotes: texts.voucherNotes,
  };
}

// ---- Changing

// Everything below changes money or hotels, so the booking is locked until it is done
async function changeBooking(id: string, change: (tx: Transaction) => Promise<unknown>) {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ status: quotes.status })
      .from(bookings)
      .innerJoin(quotes, eq(quotes.id, bookings.quoteId))
      .where(eq(bookings.id, id))
      .for("update", { of: bookings });
    if (!row) throw new NotFoundError("Booking");
    if (row.status !== "accepted") {
      throw new AppError(409, "BOOKING_CANCELLED", "This booking is cancelled, so it cannot change");
    }
    await change(tx);
  });
  return getBooking(id);
}

export const updateBooking = (id: string, guestName: string) =>
  changeBooking(id, async (tx) => {
    const [saved] = await tx.select().from(bookings).where(eq(bookings.id, id));
    if (saved.guestName === guestName) return;
    // The name is on every paper, so all of them must go out again
    await tx.update(bookings).set({ guestName, confirmationSentAt: null }).where(eq(bookings.id, id));
    await tx.update(bookingStays).set({ voucherSentAt: null }).where(eq(bookingStays.bookingId, id));
    await askDriverAgain(tx, id);
  });

export const addPayment = (id: string, input: PaymentInput, user: SessionUser) =>
  changeBooking(id, async (tx) => {
    if (input.paidOn > today()) throw new AppError(400, "WRONG_DATE", "The payment day cannot be in the future");
    const [money] = await tx
      .select({ total, paid })
      .from(bookings)
      .innerJoin(quotes, eq(quotes.id, bookings.quoteId))
      .where(eq(bookings.id, id));
    const balance = money.total - money.paid;
    if (input.amount > balance) {
      throw new AppError(400, "TOO_MUCH", `That is more than the balance of ${rupees(Math.max(0, balance))}. Check the zeros.`);
    }
    await tx.insert(bookingPayments).values({ ...input, bookingId: id, receivedBy: user.id });
  });

export const removePayment = (id: string, paymentId: string) =>
  changeBooking(id, async (tx) => {
    const [removed] = await tx
      .delete(bookingPayments)
      .where(and(eq(bookingPayments.id, paymentId), eq(bookingPayments.bookingId, id)))
      .returning({ id: bookingPayments.id });
    if (!removed) throw new NotFoundError("Payment");
  });

export const updateStay = (id: string, stayId: string, { isConfirmed, ...input }: StayInput) =>
  changeBooking(id, async (tx) => {
    const [stay] = await tx
      .select()
      .from(bookingStays)
      .where(and(eq(bookingStays.id, stayId), eq(bookingStays.bookingId, id)));
    if (!stay) throw new NotFoundError("Hotel of this booking");
    const [hotel] = await tx.select().from(hotels).where(eq(hotels.id, input.hotelId));
    if (!hotel || hotel.cityId !== stay.cityId) {
      throw new AppError(400, "WRONG_HOTEL", `Choose a hotel in ${stay.city}`);
    }
    if (isConfirmed && !input.address) {
      throw new AppError(400, "NO_ADDRESS", "Write the hotel address. The guest needs it to find the hotel.");
    }

    // Written down once, known for the next booking
    if (input.address) {
      await tx.update(hotels).set({ address: input.address }).where(and(eq(hotels.id, hotel.id), isNull(hotels.address)));
    }
    // The database keeps the keys of JSON in its own order, so compare the values one by one
    const describe = (lines: RoomLine[]) =>
      JSON.stringify(lines.map((line) => [line.roomType, line.mealPlan, line.rooms, line.extraBeds]));
    const isOther = hotel.id !== stay.hotelId || describe(input.roomLines) !== describe(stay.roomLines);
    await tx
      .update(bookingStays)
      .set({
        ...input,
        hotel: hotel.name,
        confirmedAt: isConfirmed ? (isOther ? new Date() : (stay.confirmedAt ?? new Date())) : null,
        voucherSentAt: null, // the guest may have an old voucher now
      })
      .where(eq(bookingStays.id, stayId));
    if (isOther) await tx.update(bookings).set({ confirmationSentAt: null }).where(eq(bookings.id, id));
    // The driver needs the hotel and how to find it. The rooms do not matter for him.
    if (hotel.id !== stay.hotelId || input.address !== stay.address || input.phone !== stay.phone) await askDriverAgain(tx, id);
  });

// The drivers of earlier trips, so nobody types the same phone number twice
export async function listDrivers() {
  const { name, phone, vehicle } = bookingDrivers;
  const rows = await db.select({ name, phone, vehicle }).from(bookingDrivers).orderBy(desc(bookingDrivers.createdAt)).limit(500);
  return rows.filter((row, i) => rows.findIndex((other) => other.phone === row.phone) === i);
}

export const addDriver = (id: string, input: DriverInput) =>
  changeBooking(id, (tx) => tx.insert(bookingDrivers).values({ ...input, bookingId: id }));

const isDriver = (id: string, driverId: string) => and(eq(bookingDrivers.id, driverId), eq(bookingDrivers.bookingId, id));

export const updateDriver = (id: string, driverId: string, input: DriverInput) =>
  changeBooking(id, async (tx) => {
    const [saved] = await tx
      .update(bookingDrivers)
      .set({ ...input, sentAt: null })
      .where(isDriver(id, driverId))
      .returning({ id: bookingDrivers.id });
    if (!saved) throw new NotFoundError("Driver");
  });

export const removeDriver = (id: string, driverId: string) =>
  changeBooking(id, async (tx) => {
    const [removed] = await tx.delete(bookingDrivers).where(isDriver(id, driverId)).returning({ id: bookingDrivers.id });
    if (!removed) throw new NotFoundError("Driver");
  });

export const markSent = (id: string, input: SentInput) =>
  changeBooking(id, async (tx) => {
    if (input.paper === "confirmation") {
      const payments = await tx.$count(bookingPayments, eq(bookingPayments.bookingId, id));
      if (payments === 0) {
        throw new AppError(409, "NOT_PAID", "Write down the payment first. The confirmation says that you received it.");
      }
      await tx.update(bookings).set({ confirmationSentAt: new Date() }).where(eq(bookings.id, id));
      return;
    }
    if (input.paper === "driver") {
      const [sent] = await tx
        .update(bookingDrivers)
        .set({ sentAt: new Date() })
        .where(isDriver(id, input.driverId))
        .returning({ id: bookingDrivers.id });
      if (!sent) throw new NotFoundError("Driver");
      return;
    }
    const [stay] = await tx
      .select()
      .from(bookingStays)
      .where(and(eq(bookingStays.id, input.stayId), eq(bookingStays.bookingId, id)));
    if (!stay) throw new NotFoundError("Hotel of this booking");
    if (!stay.confirmedAt) {
      throw new AppError(409, "HOTEL_NOT_CONFIRMED", "Ask the hotel first. The guest must not arrive without a room.");
    }
    await tx.update(bookingStays).set({ voucherSentAt: new Date() }).where(eq(bookingStays.id, stay.id));
  });
