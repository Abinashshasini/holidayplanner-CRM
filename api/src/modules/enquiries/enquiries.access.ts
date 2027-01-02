import { and, eq, exists, inArray, isNotNull, isNull, not, notExists, notInArray, or } from "drizzle-orm";
import { db } from "../../db";
import { customers, enquiries, users } from "../../db/schema";
import type { SessionUser } from "../auth/auth.service";

// Who may see what. Everything about sharing leads starts here, so the rule is written once.
// An admin sees all. Sales see every lead that has a person, but not the ones an admin still has to give out.

export function visibleEnquiries(user: SessionUser) {
  return user.role === "admin" ? undefined : isNotNull(enquiries.assignedTo);
}

// A customer who only has a waiting lead is hidden too. Otherwise the phone number could still be found.
export function visibleCustomers(user: SessionUser) {
  if (user.role === "admin") return undefined;
  const own = db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.customerId, customers.id));
  const given = db
    .select({ id: enquiries.id })
    .from(enquiries)
    .where(and(eq(enquiries.customerId, customers.id), isNotNull(enquiries.assignedTo)));
  return or(exists(given), notExists(own));
}

// Nobody has it, or the person who had it cannot log in any more. Finished leads need nobody.
export function isWaitingForPerson() {
  const switchedOff = db.select({ id: users.id }).from(users).where(not(users.isActive));
  return and(
    notInArray(enquiries.status, ["won", "lost"]),
    or(isNull(enquiries.assignedTo), inArray(enquiries.assignedTo, switchedOff)),
  );
}

// An admin gave it to this user, and the user did not open it yet
export const isNewFor = (userId: string) =>
  and(eq(enquiries.assignedTo, userId), isNotNull(enquiries.assignedAt), isNull(enquiries.openedAt));
