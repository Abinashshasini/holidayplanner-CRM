import type { MealPlan } from "./quotes.pricing";

// The shapes saved inside a quote. They hold names as well as ids,
// so a quote still reads correctly after a hotel is renamed.

// No cityId: a night on the train, so there is no hotel
export type QuoteStop = { cityId: string | null; city: string; nights: number };

// A room for a few hours when the guests arrive early in the morning
export type QuoteRefresh = { cityId: string; city: string; rooms: number };

export const stepKinds = [
  "pickup",
  "breakfast",
  "freshen",
  "checkout",
  "place",
  "note",
  "checkin",
  "drop",
  "night",
] as const;

// One thing that happens on a day, in the order it happens
export type QuoteStep = {
  kind: (typeof stepKinds)[number];
  time: string | null; // "17:00"
  text: string; // for a place: its name
  about: string | null; // for a place: one line about it
};

export type QuoteDay = {
  date: string;
  title: string;
  description: string | null;
  steps: QuoteStep[];
};

// A trip without dates, people, hotels and prices. Every quote can become one.
export type PackagePlan = {
  arrival: string | null;
  departure: string | null;
  stops: QuoteStop[];
  days: { title: string; description: string | null; steps: QuoteStep[] }[];
};

export type QuoteVehicle = {
  vehicleId: string;
  name: string;
  seats: number;
  kmPerDay: number;
  count: number;
  days: number;
  pricePerDay: number; // our cost: never sent to sales
};

// "4 triple rooms with breakfast"
export type RoomLine = {
  roomType: string;
  sleeps: number; // people in one room, without an extra bed
  mealPlan: MealPlan;
  rooms: number;
  extraBeds: number;
};

export type QuoteStay = RoomLine & {
  hotelId: string;
  hotel: string;
  stars: number | null;
  similar: string[]; // other hotels we may use instead
};

// What the customer and sales may see
// Every amount here has GST inside, because that is how people talk about a price.
// Quotes made before 31 December 2026 have "price" (before GST) in place of the first two.
export type QuotePrice = {
  calculated: number; // what the hotels, the car, our margin and GST come to
  quoted: number; // the price we tell: the same, or rounded up by sales
  discount: number; // taken off the quoted price
  gst: number; // the part of the total that is GST
  total: number; // what the customer pays
};

// Only an admin may see these
export type QuoteCosts = {
  hotelCost: number;
  hotelMargin: number;
  vehicleCost: number;
  percentMargin: number;
  profit: number;
};

export type QuoteOption = {
  name: string;
  description: string | null;
  // One list for each stop, in the same order. A big group has more room types, or even two hotels.
  // A night on the train has an empty list.
  stays: QuoteStay[][];
  refresh: QuoteStay | null;
  price: QuotePrice;
  costs: QuoteCosts;
};

// The company details and rules as they were on the day the quote was made
export type QuoteDocument = {
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWebsite: string;
  gstin: string;
  inclusions: string;
  exclusions: string;
  travelNotes: string;
  cancellationPolicy: string;
  paymentDetails: string;
  contactNumbers: string;
  upiId: string;
  advancePercent: number;
};
