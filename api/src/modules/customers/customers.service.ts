import { and, desc, eq, getColumns, ilike, like } from "drizzle-orm";
import { db } from "../../db";
import { customers, enquiries, users } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import { toOffset } from "../../shared/pagination";
import type { SessionUser } from "../auth/auth.service";
import { visibleCustomers, visibleEnquiries } from "../enquiries/enquiries.access";
import type { ListCustomersQuery, UpdateCustomerInput } from "./customers.validation";

// In LIKE, % and _ mean "anything". The backslash makes them normal characters.
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

// Also used by the enquiries, so a name or a phone number is found the same way everywhere
export function customerFilter(search?: string) {
  if (!search) return undefined;

  // Only digits, spaces and + ( ) - means a phone number, typed in any style
  if (/^[\d\s+()-]*\d[\d\s+()-]*$/.test(search)) {
    const digits = search.replace(/\D/g, "").replace(/^0+/, "");
    return like(customers.phone, `%${digits}%`);
  }
  return ilike(customers.name, `%${escapeLike(search)}%`);
}

export async function listCustomers(query: ListCustomersQuery, user: SessionUser) {
  const filter = and(customerFilter(query.search), visibleCustomers(user));
  const items = await db
    .select()
    .from(customers)
    .where(filter)
    .orderBy(desc(customers.createdAt), desc(customers.id))
    .limit(query.limit)
    .offset(toOffset(query));
  const total = await db.$count(customers, filter);
  return { items, page: query.page, limit: query.limit, total };
}

export async function getCustomer(id: string, user: SessionUser) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, id), visibleCustomers(user)));
  if (!customer) throw new NotFoundError("Customer");

  const customerEnquiries = await db
    .select({ ...getColumns(enquiries), assignedToName: users.name })
    .from(enquiries)
    .leftJoin(users, eq(users.id, enquiries.assignedTo)) // assignedTo can be empty
    .where(and(eq(enquiries.customerId, id), visibleEnquiries(user)))
    .orderBy(desc(enquiries.createdAt), desc(enquiries.id));
  return { ...customer, enquiries: customerEnquiries };
}

export async function updateCustomer(id: string, input: UpdateCustomerInput, user: SessionUser) {
  const [updated] = await db
    .update(customers)
    .set(input)
    .where(and(eq(customers.id, id), visibleCustomers(user)))
    .returning({ id: customers.id });
  if (!updated) throw new NotFoundError("Customer");
  return getCustomer(updated.id, user);
}

// No createCustomer: a customer is created with their first enquiry
