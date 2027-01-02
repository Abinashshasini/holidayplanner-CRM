import { createInterface } from "node:readline/promises";
import { sql } from "drizzle-orm";
import { env } from "../config/env";
import { db } from "./index";
import { bookingDrivers, bookingPayments, bookings, bookingStays, customers, enquiries, quotes, settings } from "./schema";

// Deletes every customer, enquiry, quote, booking and payment, so you can test from the start.
//   npm run db:clear
// Cities, places, ready-made days, hotels, room prices, cars, users and settings stay.

async function clear() {
  if (env.NODE_ENV === "production") throw new Error("This is only for your own computer");

  const counts = {
    customers: await db.$count(customers),
    enquiries: await db.$count(enquiries),
    quotes: await db.$count(quotes),
    bookings: await db.$count(bookings),
    payments: await db.$count(bookingPayments),
  };
  console.log("This deletes ALL of these, and you cannot get them back:");
  console.table(counts);

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question('Type "yes" to delete them: ');
  terminal.close();
  if (answer.trim().toLowerCase() !== "yes") {
    console.log("Nothing was deleted.");
    return;
  }

  // All of it, or nothing
  await db.transaction(async (tx) => {
    // The first booking number is used again, so you go on from the same one
    const [first] = await tx.select({ number: sql<number | null>`min(${bookings.number})` }).from(bookings);
    if (first.number !== null) await tx.update(settings).set({ nextBookingNumber: first.number });

    // Children first: Postgres refuses to delete a row that something still points to
    await tx.delete(bookingPayments);
    await tx.delete(bookingDrivers);
    await tx.delete(bookingStays);
    await tx.delete(bookings);
    await tx.delete(quotes);
    await tx.delete(enquiries);
    await tx.delete(customers);
    await tx.execute(sql`ALTER SEQUENCE quote_number_seq RESTART WITH 1`);
  });
  console.log("Done. Your next quote is HP-0001. Hotels, cars, places and ready-made days are still here.");
}

clear()
  .catch((err) => {
    console.error(err.cause ?? err);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
