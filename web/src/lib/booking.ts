import { addDays } from "./format";
import type { Booking, BookingRow } from "./types";

// "HP/26/033", the way the office always wrote it
export const bookingNumber = ({ number, bookedOn }: { number: number; bookedOn: string }) =>
  `HP/${bookedOn.slice(2, 4)}/${String(number).padStart(3, "0")}`;

// The second hotel of booking HP/26/033 has voucher HP/26/033-2
export const voucherNumber = (booking: Pick<Booking, "number" | "bookedOn">, position: number) =>
  `${bookingNumber(booking)}-${position + 1}`;

export type BookingStep = "cancelled" | "payment" | "confirmation" | "hotels" | "vouchers" | "driver" | "balance" | "ready";

type Progress = Pick<
  BookingRow,
  "status" | "paid" | "total" | "confirmationSentAt" | "stayCount" | "confirmedCount" | "sentCount" | "needsDriver" | "startDate" | "nights"
>;

const WEEK = 7;
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// The one thing to do now. The list and the page use the same rule, so they never disagree.
export function bookingStep(row: Progress): BookingStep {
  if (row.status !== "accepted") return "cancelled";
  if (row.paid === 0) return "payment";
  if (!row.confirmationSentAt) return "confirmation";
  if (row.confirmedCount < row.stayCount) return "hotels";
  if (row.sentCount < row.stayCount) return "vouchers";
  // The office finds a driver a few days before the trip. In the last week it is more urgent than the balance.
  const needsDriver = row.needsDriver && addDays(row.startDate, row.nights) >= today();
  if (needsDriver && row.startDate <= addDays(today(), WEEK)) return "driver";
  if (row.paid < row.total) return "balance";
  return needsDriver ? "driver" : "ready";
}

export const progressOf = (booking: Booking): Progress => ({
  ...booking,
  stayCount: booking.stays.length,
  confirmedCount: booking.stays.filter((stay) => stay.confirmedAt).length,
  sentCount: booking.stays.filter((stay) => stay.voucherSentAt).length,
});
