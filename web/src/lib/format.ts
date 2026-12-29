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

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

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
