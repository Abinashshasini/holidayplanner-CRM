import { and, desc, eq, getColumns, gte, ilike, inArray, isNull, lte, max, ne, or, sql } from "drizzle-orm";
import { db } from "../../db";
import { bookings, customers, enquiries, hotelRates, quotes, users } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import { toOffset } from "../../shared/pagination";
import type { SessionUser } from "../auth/auth.service";
import { openBooking } from "../bookings/bookings.service";
import { escapeLike } from "../customers/customers.service";
import { visibleEnquiries } from "../enquiries/enquiries.access";
import { getSettings } from "../settings/settings.service";
import { buildQuote } from "./quotes.builder";
import { addDays, findBookableRooms, listNights } from "./quotes.pricing";
import type {
  ListQuotesQuery,
  QuoteInput,
  QuoteStatusInput,
  RoomsQuery,
} from "./quotes.validation";

// The server may run in another time zone, but the office is in India
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export async function getDefaults() {
  const settings = await getSettings();
  return { validUntil: addDays(today(), settings.quoteValidDays), gstPercent: settings.gstPercent };
}

export async function listRooms({ hotelId, startDate, nights }: RoomsQuery) {
  const dates = listNights(startDate, nights);
  const rates = await db
    .select()
    .from(hotelRates)
    .where(
      and(
        eq(hotelRates.hotelId, hotelId),
        lte(hotelRates.startDate, dates[dates.length - 1]),
        gte(hotelRates.endDate, startDate),
      ),
    )
    .orderBy(hotelRates.roomType, hotelRates.mealPlan);
  return findBookableRooms(rates, dates);
}

function searchFilter(search?: string) {
  if (!search) return undefined;
  const number = /^(?:hp-?)?0*(\d{1,8})$/i.exec(search)?.[1];
  return or(
    ilike(quotes.customerName, `%${escapeLike(search)}%`),
    number ? eq(quotes.number, Number(number)) : undefined,
  );
}

export async function listQuotes(query: ListQuotesQuery) {
  const filter = and(
    query.status ? eq(quotes.status, query.status) : undefined,
    query.enquiryId ? eq(quotes.enquiryId, query.enquiryId) : undefined,
    query.customerId
      ? inArray(
          quotes.enquiryId,
          db
            .select({ id: enquiries.id })
            .from(enquiries)
            .where(eq(enquiries.customerId, query.customerId)),
        )
      : undefined,
    query.assignedTo
      ? inArray(
          quotes.enquiryId,
          db
            .select({ id: enquiries.id })
            .from(enquiries)
            .where(eq(enquiries.assignedTo, query.assignedTo)),
        )
      : undefined,
    searchFilter(query.search),
  );
  const rows = await db
    .select({
      id: quotes.id,
      number: quotes.number,
      version: quotes.version,
      status: quotes.status,
      title: quotes.title,
      customerName: quotes.customerName,
      customerPhone: quotes.customerPhone,
      startDate: quotes.startDate,
      nights: quotes.nights,
      stops: quotes.stops,
      validUntil: quotes.validUntil,
      acceptedOption: quotes.acceptedOption,
      options: quotes.options,
      createdByName: users.name,
      createdAt: quotes.createdAt,
      bookingId: bookings.id,
    })
    .from(quotes)
    .innerJoin(users, eq(users.id, quotes.createdBy))
    .leftJoin(bookings, eq(bookings.quoteId, quotes.id))
    .where(filter)
    .orderBy(desc(quotes.createdAt), desc(quotes.id))
    .limit(query.limit)
    .offset(toOffset(query));
  const total = await db.$count(quotes, filter);

  // A list needs only the name and total of each option
  const items = rows.map(({ options, ...row }) => ({
    ...row,
    options: options.map((option) => ({ name: option.name, total: option.price.total })),
  }));
  return { items, page: query.page, limit: query.limit, total };
}

export async function getQuote(id: string) {
  const [quote] = await db
    .select({
      ...getColumns(quotes),
      customerId: enquiries.customerId,
      createdByName: users.name,
      bookingId: bookings.id,
    })
    .from(quotes)
    .innerJoin(enquiries, eq(enquiries.id, quotes.enquiryId))
    .innerJoin(users, eq(users.id, quotes.createdBy))
    .leftJoin(bookings, eq(bookings.quoteId, quotes.id))
    .where(eq(quotes.id, id));
  if (!quote) throw new NotFoundError("Quote");

  const versions = await db
    .select({ id: quotes.id, version: quotes.version, status: quotes.status })
    .from(quotes)
    .where(eq(quotes.number, quote.number))
    .orderBy(desc(quotes.version));
  return { ...quote, versions };
}

export type FullQuote = Awaited<ReturnType<typeof getQuote>>;

export async function createQuote(input: QuoteInput, user: SessionUser) {
  const [customer] = await db
    .select({ name: customers.name, phone: customers.phone })
    .from(enquiries)
    .innerJoin(customers, eq(customers.id, enquiries.customerId))
    .where(and(eq(enquiries.id, input.enquiryId), visibleEnquiries(user)));
  if (!customer) throw new NotFoundError("Enquiry");

  const details = await buildQuote(input, user.role !== "admin");
  const [created] = await db
    .insert(quotes)
    .values({
      ...details,
      // The database counts, so two people saving at the same moment never share a number
      number: sql`nextval('quote_number_seq')`,
      enquiryId: input.enquiryId,
      createdBy: user.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      salesName: user.name,
      salesPhone: user.phone,
    })
    .returning({ id: quotes.id });
  // An admin who makes a quote for a waiting lead works on it, so the lead is theirs now
  await db
    .update(enquiries)
    .set({ assignedTo: user.id, assignedAt: new Date(), openedAt: new Date() })
    .where(and(eq(enquiries.id, input.enquiryId), isNull(enquiries.assignedTo)));
  return getQuote(created.id);
}

const notADraft = () =>
  new AppError(409, "NOT_A_DRAFT", "This quote was already sent. Make a new version to change it.");

export async function updateQuote(id: string, input: QuoteInput, user: SessionUser) {
  const saved = await getQuote(id);
  if (saved.status !== "draft") throw notADraft();
  if (saved.enquiryId !== input.enquiryId.toLowerCase()) {
    throw new AppError(400, "WRONG_ENQUIRY", "A quote cannot move to another enquiry");
  }

  const details = await buildQuote(input, user.role !== "admin");
  // The status is checked again here, in case someone sent it a moment ago
  const [updated] = await db
    .update(quotes)
    .set(details)
    .where(and(eq(quotes.id, id), eq(quotes.status, "draft")))
    .returning({ id: quotes.id });
  if (!updated) throw notADraft();
  return getQuote(id);
}

// Copies a sent quote into a new draft. The old version stays as the customer saw it.
export async function createVersion(id: string, user: SessionUser) {
  const [saved] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!saved) throw new NotFoundError("Quote");

  const [draft] = await db
    .select({ id: quotes.id })
    .from(quotes)
    .where(and(eq(quotes.number, saved.number), eq(quotes.status, "draft")));
  if (draft) return getQuote(draft.id); // one draft at a time is enough

  const [latest] = await db
    .select({ version: max(quotes.version) })
    .from(quotes)
    .where(eq(quotes.number, saved.number));
  const { validUntil } = await getDefaults();
  const { id: _id, createdAt, updatedAt, ...copy } = saved;

  const [created] = await db
    .insert(quotes)
    .values({
      ...copy,
      version: (latest.version ?? 0) + 1,
      status: "draft",
      createdBy: user.id,
      salesName: user.name,
      salesPhone: user.phone,
      validUntil,
      sentAt: null,
      decidedAt: null,
      acceptedOption: null,
    })
    .returning({ id: quotes.id });
  return getQuote(created.id);
}

// Which status may follow which. Anything not listed here is refused.
const nextStatuses = {
  draft: ["sent"],
  sent: ["accepted", "rejected"],
  accepted: ["rejected"], // the customer cancelled
  rejected: ["accepted"], // the customer came back
} as const;

export async function changeStatus(id: string, input: QuoteStatusInput) {
  const quote = await getQuote(id);
  if (!(nextStatuses[quote.status] as readonly string[]).includes(input.status)) {
    throw new AppError(409, "WRONG_STATUS", `A ${quote.status} quote cannot become ${input.status}`);
  }
  if (input.status === "accepted") {
    if (!quote.options[input.acceptedOption!]) {
      throw new AppError(400, "WRONG_OPTION", "This quote does not have that option");
    }
  }

  // The quote, its enquiry and its booking change together, or not at all
  await db.transaction(async (tx) => {
    if (input.status === "accepted") {
      // The customer changed the trip after booking it. Only one version can be the booked one.
      await tx
        .update(quotes)
        .set({ status: "rejected", acceptedOption: null, decidedAt: new Date() })
        .where(and(eq(quotes.number, quote.number), ne(quotes.id, id), eq(quotes.status, "accepted")));
    }
    const [updated] = await tx
      .update(quotes)
      .set({
        status: input.status,
        acceptedOption: input.status === "accepted" ? input.acceptedOption : null,
        ...(input.status === "sent" ? { sentAt: new Date() } : { decidedAt: new Date() }),
      })
      .where(and(eq(quotes.id, id), eq(quotes.status, quote.status)))
      .returning({ id: quotes.id });
    if (!updated) throw new AppError(409, "WRONG_STATUS", "Someone else just changed this quote");

    if (input.status === "sent") {
      await tx
        .update(enquiries)
        .set({ status: "quoted" })
        .where(
          and(eq(enquiries.id, quote.enquiryId), inArray(enquiries.status, ["new", "contacted"])),
        );
    }
    if (input.status === "accepted") {
      await tx.update(enquiries).set({ status: "won" }).where(eq(enquiries.id, quote.enquiryId));
      await openBooking(tx, id);
    }
    if (quote.status === "accepted" && input.status === "rejected") {
      // Cancelled, so it is not won any more, unless another quote for it is still accepted
      const [other] = await tx
        .select({ id: quotes.id })
        .from(quotes)
        .where(and(eq(quotes.enquiryId, quote.enquiryId), eq(quotes.status, "accepted")))
        .limit(1);
      if (!other) {
        await tx
          .update(enquiries)
          .set({ status: "quoted" })
          .where(and(eq(enquiries.id, quote.enquiryId), eq(enquiries.status, "won")));
      }
    }
  });
  return getQuote(id);
}
