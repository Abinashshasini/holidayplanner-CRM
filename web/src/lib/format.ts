import type { EnquiryDetails, RoomLine } from "./types";
import { mealPlans } from "./types";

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

// 1 day, 2 days, 2 enquiries
export const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`}`;

// "30 Jan 2027, 3 nights, 2 adults, 1 child"
export function tripSummary(e: EnquiryDetails) {
  const children = e.childrenAges.length;
  return [
    e.startDate && formatDate(e.startDate),
    e.nights && plural(e.nights, "night"),
    plural(e.adults, "adult"),
    children > 0 && (children === 1 ? "1 child" : `${children} children`),
  ]
    .filter((part) => typeof part === "string")
    .map((part) => part.replace(/ /g, "\u00a0")) // "2 adults" never breaks over two lines
    .join(", ");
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

// "+919861151591" becomes "+91 98611 51591". \u00a0 is a space that never breaks over two lines.
export const formatPhone = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, "+91\u00a0$1\u00a0$2");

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
export function roomSummary(lines: Pick<RoomLine, "rooms" | "extraBeds">[]) {
  const rooms = lines.reduce((sum, line) => sum + line.rooms, 0);
  const extraBeds = lines.reduce((sum, line) => sum + line.extraBeds, 0);
  return extraBeds > 0 ? `${plural(rooms, "room")}, ${plural(extraBeds, "extra bed")}` : plural(rooms, "room");
}

// "4 x Triple, breakfast"
export const roomText = ({ roomType, mealPlan, rooms, extraBeds }: RoomLine) =>
  `${rooms} x ${roomType}${extraBeds > 0 ? ` with ${plural(extraBeds, "extra bed")}` : ""}, ${mealPlans[mealPlan].toLowerCase()}`;

// The rooms of one city, put together by hotel. A big group can sleep in two.
export const byHotel = <T extends { hotelId: string }>(lines: T[]) =>
  [...new Set(lines.map((line) => line.hotelId))].map((id) => lines.filter((line) => line.hotelId === id));

type Stop = { cityId: string | null; city: string; nights: number };

// Puri in two hotels is still one Puri: one night and one night become two
export function joinStops(stops: Stop[]) {
  const joined: Stop[] = [];
  for (const stop of stops) {
    const last = joined.at(-1);
    if (last && last.cityId === stop.cityId) joined[joined.length - 1] = { ...last, nights: last.nights + stop.nights };
    else joined.push(stop);
  }
  return joined;
}

// A night on the train is not a city
export const cityNames = (stops: Stop[]) =>
  joinStops(stops)
    .filter((stop) => stop.cityId !== null)
    .map((stop) => stop.city);

// "17:00" becomes "5:00 pm"
export function formatTime(time: string) {
  const [hour, minute] = time.split(":");
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "am" : "pm"}`;
}

// "10:00 am, Bhubaneswar airport"
export const timeAndPlace = (time: string | null, place: string | null) =>
  [time && formatTime(time), place].filter(Boolean).join(", ") || null;

// The font in our PDFs has English letters only. Give it anything that will be printed.
export const hasIndianScript = (value: unknown) => /[\u0900-\u0DFF]/.test(JSON.stringify(value));

export const isExpired = (quote: { status: string; validUntil: string }) =>
  quote.status === "sent" && quote.validUntil < new Date().toLocaleDateString("en-CA");

// "Mon, 21 Dec"
export function shortDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
