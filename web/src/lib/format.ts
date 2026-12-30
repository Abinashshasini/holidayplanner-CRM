import type { EnquiryDetails } from "./types";

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

// "2026-12-21" has no time, so it is read as a local date and never moves by a day
export function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// The text an <input type="datetime-local"> needs, in this computer's time zone
export function toLocalInput(value: string) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export const isFollowUpDue = (e: EnquiryDetails) =>
  e.nextFollowUpAt !== null &&
  new Date(e.nextFollowUpAt).getTime() <= Date.now() &&
  e.status !== "won" &&
  e.status !== "lost";

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function tripSummary(e: EnquiryDetails) {
  const children = e.childrenAges.length;
  return [
    e.startDate && formatDate(e.startDate),
    e.nights && plural(e.nights, "night"),
    plural(e.adults, "adult"),
    children > 0 && (children === 1 ? "1 child" : `${children} children`),
  ]
    .filter(Boolean)
    .join(" · ");
}

const inIndia = { timeZone: "Asia/Kolkata" } as const;

// "Today, 4:30 pm" or "Yesterday, 11:00 am", because that is how people talk about calls
export function formatWhen(value: string) {
  const date = new Date(value);
  const day = (d: Date) => d.toLocaleDateString("en-CA", inIndia);
  const time = date.toLocaleTimeString("en-IN", { ...inIndia, hour: "numeric", minute: "2-digit" });
  const distance = Math.round((Date.parse(day(date)) - Date.parse(day(new Date()))) / 86_400_000);
  if (distance === 0) return `Today, ${time}`;
  if (distance === -1) return `Yesterday, ${time}`;
  if (distance === 1) return `Tomorrow, ${time}`;
  return `${date.toLocaleDateString("en-IN", { ...inIndia, day: "numeric", month: "short" })}, ${time}`;
}

export const whatsAppLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export const quoteNumber = (quote: { number: number; version: number }) =>
  `HP-${String(quote.number).padStart(4, "0")}${quote.version > 1 ? ` v${quote.version}` : ""}`;

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

// "2 adults, 1 child (age 12)"
export function travellers(adults: number, childrenAges: number[]) {
  const children = childrenAges.length;
  if (children === 0) return plural(adults, "adult");
  const ages = [...childrenAges].sort((a, b) => a - b).join(", ");
  return `${plural(adults, "adult")}, ${children === 1 ? `1 child (age ${ages})` : `${children} children (ages ${ages})`}`;
}

// "1 room, 1 extra bed"
export const roomSummary = (rooms: number, extraBeds: number) =>
  extraBeds > 0 ? `${plural(rooms, "room")}, ${plural(extraBeds, "extra bed")}` : plural(rooms, "room");

export const isExpired = (quote: { status: string; validUntil: string }) =>
  quote.status === "sent" && quote.validUntil < new Date().toLocaleDateString("en-CA");
