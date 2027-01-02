import { and, asc, desc, eq, getColumns, inArray, isNull, lte, notInArray, sql } from "drizzle-orm";
import { db } from "../../db";
import { customers, enquiries, users } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import { toOffset } from "../../shared/pagination";
import type { SessionUser } from "../auth/auth.service";
import { customerFilter } from "../customers/customers.service";
import { isNewFor, isWaitingForPerson, visibleEnquiries } from "./enquiries.access";
import type {
  AssignEnquiriesInput,
  CreateEnquiryInput,
  ListEnquiriesQuery,
  UpdateEnquiryInput,
} from "./enquiries.validation";

// Every read returns the enquiry plus the names a person needs to see
function selectEnquiries() {
  return db
    .select({
      ...getColumns(enquiries),
      customerName: customers.name,
      customerPhone: customers.phone,
      assignedToName: users.name,
      assignedToIsActive: users.isActive, // null when nobody has it
    })
    .from(enquiries)
    .innerJoin(customers, eq(customers.id, enquiries.customerId))
    // leftJoin keeps enquiries that nobody is assigned to
    .leftJoin(users, eq(users.id, enquiries.assignedTo));
}

function listFilter(query: ListEnquiriesQuery, user: SessionUser) {
  // and() skips the undefined ones, so only the filters that were sent are used
  return and(
    visibleEnquiries(user),
    query.status ? eq(enquiries.status, query.status) : undefined,
    query.source ? eq(enquiries.source, query.source) : undefined,
    query.assignedTo === "nobody" ? isWaitingForPerson() : undefined,
    query.assignedTo && query.assignedTo !== "nobody"
      ? eq(enquiries.assignedTo, query.assignedTo)
      : undefined,
    // A subquery and not a join, because the total is counted without the customers table
    query.search
      ? inArray(
          enquiries.customerId,
          db.select({ id: customers.id }).from(customers).where(customerFilter(query.search)),
        )
      : undefined,
    query.followUp === "due"
      ? and(
          lte(enquiries.nextFollowUpAt, new Date()),
          notInArray(enquiries.status, ["won", "lost"]), // finished, so no call is needed
        )
      : undefined,
  );
}

export async function listEnquiries(query: ListEnquiriesQuery, user: SessionUser) {
  const filter = listFilter(query, user);
  // The person who has waited longest comes first. Otherwise, newest first.
  const order =
    query.followUp === "due"
      ? [asc(enquiries.nextFollowUpAt), asc(enquiries.id)]
      : query.assignedTo === "nobody"
        ? [asc(enquiries.createdAt), asc(enquiries.id)]
        : [desc(enquiries.createdAt), desc(enquiries.id)];

  const items = await selectEnquiries()
    .where(filter)
    .orderBy(...order)
    .limit(query.limit)
    .offset(toOffset(query));
  const total = await db.$count(enquiries, filter);
  return { items, page: query.page, limit: query.limit, total };
}

// For sales, a lead that waits for a person looks the same as one that does not exist
export async function getEnquiry(id: string, user: SessionUser) {
  const [enquiry] = await selectEnquiries().where(and(eq(enquiries.id, id), visibleEnquiries(user)));
  if (!enquiry) throw new NotFoundError("Enquiry");
  return enquiry;
}

// ---- Giving leads to people

export async function getInbox(user: SessionUser) {
  const waiting = user.role === "admin" ? await db.$count(enquiries, isWaitingForPerson()) : 0;
  const newForMe = await db.$count(enquiries, isNewFor(user.id));
  return { waiting, newForMe };
}

// Everyone who can get a lead, and how much work they have now
export async function listPeople() {
  const isOpen = notInArray(enquiries.status, ["won", "lost"]);
  return db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      openLeads: sql<number>`count(${enquiries.id}) FILTER (WHERE ${isOpen})::int`,
    })
    .from(users)
    .leftJoin(enquiries, eq(enquiries.assignedTo, users.id))
    .where(eq(users.isActive, true))
    .groupBy(users.id)
    .orderBy(asc(users.name), asc(users.id));
}

// The three columns always change together. Your own lead is not new for you.
function assignment(assignedTo: string | null, user: SessionUser) {
  const now = new Date();
  return {
    assignedTo,
    assignedAt: assignedTo ? now : null,
    openedAt: assignedTo === user.id ? now : null,
  };
}

export async function assignEnquiries(input: AssignEnquiriesInput, user: SessionUser) {
  if (input.assignedTo) await ensureActiveUser(input.assignedTo);
  const changed = await db
    .update(enquiries)
    .set(assignment(input.assignedTo?.toLowerCase() ?? null, user))
    .where(
      and(
        inArray(enquiries.id, input.ids),
        // Skips the ones this person already has, so they do not turn "new" again
        sql`${enquiries.assignedTo} IS DISTINCT FROM ${input.assignedTo}::uuid`,
      ),
    )
    .returning({ id: enquiries.id });
  return { count: changed.length };
}

// Only the person who got the lead can do this. For others, nothing happens.
export async function markOpened(id: string, user: SessionUser) {
  await db
    .update(enquiries)
    .set({ openedAt: new Date() })
    .where(and(eq(enquiries.id, id), eq(enquiries.assignedTo, user.id), isNull(enquiries.openedAt)));
}

async function ensureActiveUser(userId: string) {
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isActive, true)));
  if (!user) {
    throw new AppError(400, "INVALID_ASSIGNEE", "The assigned user does not exist or is switched off");
  }
}

// Sales always get their own enquiries. An admin may choose someone, or nobody.
async function resolveAssignee(requested: string | null | undefined, user: SessionUser) {
  if (user.role !== "admin") return user.id;
  if (!requested) return null;
  await ensureActiveUser(requested);
  return requested;
}

export async function createEnquiry(input: CreateEnquiryInput, user: SessionUser) {
  const { customer, ...details } = input;
  const assignedTo = await resolveAssignee(details.assignedTo, user);

  const id = await db.transaction(async (tx) => {
    // Does nothing if this phone number already exists
    await tx.insert(customers).values(customer).onConflictDoNothing({ target: customers.phone });

    const [saved] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.phone, customer.phone));

    const [created] = await tx
      .insert(enquiries)
      .values({ ...details, ...assignment(assignedTo, user), customerId: saved.id })
      .returning({ id: enquiries.id });
    return created.id;
  });

  return getEnquiry(id, user);
}

export async function updateEnquiry(id: string, input: UpdateEnquiryInput, user: SessionUser) {
  // undefined means it was not sent. null means "assign to nobody".
  if (input.assignedTo !== undefined) {
    if (user.role !== "admin") {
      throw new AppError(403, "NOT_ALLOWED", "Only an admin can assign an enquiry");
    }
    if (input.assignedTo) await ensureActiveUser(input.assignedTo);
  }

  const [updated] = await db
    .update(enquiries)
    .set(input.assignedTo === undefined ? input : { ...input, ...assignment(input.assignedTo, user) })
    .where(and(eq(enquiries.id, id), visibleEnquiries(user)))
    .returning({ id: enquiries.id });
  if (!updated) throw new NotFoundError("Enquiry");
  return getEnquiry(updated.id, user);
}
