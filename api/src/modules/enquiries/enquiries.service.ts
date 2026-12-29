import { and, asc, desc, eq, getColumns, lte, notInArray } from "drizzle-orm";
import { db } from "../../db";
import { customers, enquiries, users } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import { toOffset } from "../../shared/pagination";
import type { SessionUser } from "../auth/auth.service";
import type {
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
    })
    .from(enquiries)
    .innerJoin(customers, eq(customers.id, enquiries.customerId))
    // leftJoin keeps enquiries that nobody is assigned to
    .leftJoin(users, eq(users.id, enquiries.assignedTo));
}

function listFilter(query: ListEnquiriesQuery) {
  // and() skips the undefined ones, so only the filters that were sent are used
  return and(
    query.status ? eq(enquiries.status, query.status) : undefined,
    query.source ? eq(enquiries.source, query.source) : undefined,
    query.assignedTo ? eq(enquiries.assignedTo, query.assignedTo) : undefined,
    query.followUp === "due"
      ? and(
          lte(enquiries.nextFollowUpAt, new Date()),
          notInArray(enquiries.status, ["won", "lost"]), // finished, so no call is needed
        )
      : undefined,
  );
}

export async function listEnquiries(query: ListEnquiriesQuery) {
  const filter = listFilter(query);
  // The person who has waited longest comes first. Otherwise, newest first.
  const order =
    query.followUp === "due"
      ? [asc(enquiries.nextFollowUpAt), asc(enquiries.id)]
      : [desc(enquiries.createdAt), desc(enquiries.id)];

  const items = await selectEnquiries()
    .where(filter)
    .orderBy(...order)
    .limit(query.limit)
    .offset(toOffset(query));
  const total = await db.$count(enquiries, filter);
  return { items, page: query.page, limit: query.limit, total };
}

export async function getEnquiry(id: string) {
  const [enquiry] = await selectEnquiries().where(eq(enquiries.id, id));
  if (!enquiry) throw new NotFoundError("Enquiry");
  return enquiry;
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
      .values({ ...details, assignedTo, customerId: saved.id })
      .returning({ id: enquiries.id });
    return created.id;
  });

  return getEnquiry(id);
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
    .set(input)
    .where(eq(enquiries.id, id))
    .returning({ id: enquiries.id });
  if (!updated) throw new NotFoundError("Enquiry");
  return getEnquiry(updated.id);
}
