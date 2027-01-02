import { bookingNumber } from "./booking";
import { withoutGuestTalk } from "./day-plan";
import { formatDate, formatPhone, formatTime, shortDay, timeAndPlace, travellers, whatsAppLink } from "./format";
import type { Booking, BookingStay, Driver, QuoteStep } from "./types";

// The trip as one WhatsApp message for the driver. WhatsApp prints *text* in bold.
// It has names, times and phone numbers. It has no prices, and no stories about the temples.

const hotelNames = (stays: BookingStay[]) => stays.map((stay) => stay.hotel).join(" and ");

// The words in the quote are for the guest: "Check in at your hotel in Puri and freshen up."
// The driver needs the name of the hotel.
function stepText({ kind, text }: QuoteStep, date: string, stays: BookingStay[]) {
  const words = withoutGuestTalk(text);
  const tonight = stays.filter((stay) => stay.checkIn <= date && date < stay.checkOut);
  const forHours = stays.filter((stay) => stay.checkIn === date && stay.checkOut === date);

  if (kind === "breakfast" && /^Breakfast at the hotel\.?$/.test(words)) return "Start after breakfast";
  if (kind === "freshen" && forHours.length > 0 && /^Freshen up at a hotel/.test(words)) return `Freshen up at ${hotelNames(forHours)}`;
  if (kind === "checkin" && tonight.length > 0 && /^Check in at your hotel/.test(words)) return `Check in at ${hotelNames(tonight)}`;
  if (kind === "night" && tonight.length > 0 && /(^|\. )(Overnight stay|Night) /.test(words)) {
    return `Night at ${hotelNames(tonight)}, ${tonight[0].city}`;
  }
  return words;
}

function toLine(step: QuoteStep, date: string, stays: BookingStay[]) {
  const text = stepText(step, date, stays).replace(/\.$/, "");
  if (!text) return null;
  const time = step.time ? `*${formatTime(step.time)}* ` : "";
  return `${step.kind === "place" ? "➢ " : ""}${time}${text}`;
}

export function driverMessage(booking: Booking, driver: Driver) {
  const { stays, days } = booking;
  const head = [
    "*HOLIDAY PLANNER TOURS & TRAVELS*",
    "*Trip plan for the driver*",
    "",
    `*Booking ID:* ${bookingNumber(booking)}`,
    `*Driver:* ${driver.name}`,
    `*Vehicle:* ${driver.vehicle}`,
    "",
    `*Customer:* ${booking.guestName}`,
    `*Contact no:* ${formatPhone(booking.customerPhone)}`,
    `*Guests:* ${travellers(booking.adults, booking.childrenAges)}`,
    `*Trip:* ${formatDate(days[0].date)} to ${formatDate(days[days.length - 1].date)}`,
    `*Pickup:* ${timeAndPlace(booking.arrivalTime, booking.arrival) ?? "ask the office"}`,
    `*Drop:* ${timeAndPlace(booking.departureTime, booking.departure) ?? "ask the office"}`,
  ];

  const hotels = stays.flatMap((stay) => [
    "",
    `*${stay.city} hotel:* ${stay.hotel}`,
    stay.checkIn === stay.checkOut ? `${shortDay(stay.checkIn)}, a few hours` : `${shortDay(stay.checkIn)} to ${shortDay(stay.checkOut)}`,
    ...(stay.address ? [stay.address] : []),
    ...(stay.phone ? [formatPhone(stay.phone)] : []),
  ]);

  const plan = days.flatMap((day, i) => [
    "",
    `*DAY ${i + 1}, ${shortDay(day.date)}*`,
    `*${day.title}*`,
    ...day.steps.map((step) => toLine(step, day.date, stays)).filter((line) => line !== null),
  ]);

  return [...head, ...hotels, ...plan, "", `Questions? Call ${booking.salesName}, ${formatPhone(booking.salesPhone)}`].join("\n");
}

export const driverLink = (driver: Driver, text: string) => `${whatsAppLink(driver.phone)}?text=${encodeURIComponent(text)}`;
