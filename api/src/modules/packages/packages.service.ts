import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "../../db";
import { packages, quotes } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import type { CreatePackageInput } from "./packages.validation";

const columns = { id: packages.id, title: packages.title, plan: packages.plan };

export const listPackages = () => db.select(columns).from(packages).orderBy(asc(packages.title));

// The database refuses it too, but this says what to do
async function checkTitle(title: string, id?: string) {
  const [other] = await db
    .select({ id: packages.id })
    .from(packages)
    .where(and(eq(packages.title, title), id ? ne(packages.id, id) : undefined));
  if (other) throw new AppError(409, "ALREADY_EXISTS", "There is a package with this name already. Choose another name.");
}

// Takes the cities and the days of a quote, and leaves out the customer, the dates and the prices
export async function createPackage({ quoteId, title }: CreatePackageInput) {
  const [quote] = await db.select().from(quotes).where(eq(quotes.id, quoteId));
  if (!quote) throw new NotFoundError("Quote");
  await checkTitle(title);
  const { arrival, departure, stops } = quote;
  const days = quote.days.map(({ title, description, steps }) => ({ title, description, steps }));
  const [created] = await db
    .insert(packages)
    .values({ title, plan: { arrival, departure, stops, days } })
    .returning(columns);
  return created;
}

export async function renamePackage(id: string, title: string) {
  await checkTitle(title, id);
  const [updated] = await db.update(packages).set({ title }).where(eq(packages.id, id)).returning(columns);
  if (!updated) throw new NotFoundError("Package");
  return updated;
}

export async function deletePackage(id: string) {
  const [deleted] = await db.delete(packages).where(eq(packages.id, id)).returning({ id: packages.id });
  if (!deleted) throw new NotFoundError("Package");
}
