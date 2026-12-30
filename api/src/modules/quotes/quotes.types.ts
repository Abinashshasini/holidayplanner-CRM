import type { MealPlan } from "./quotes.pricing";

// The shapes saved inside a quote. They hold names as well as ids,
// so a quote still reads correctly after a hotel is renamed.

export type QuoteStop = { cityId: string; city: string; nights: number };

// A room for a few hours when the guests arrive early in the morning
export type QuoteRefresh = { cityId: string; city: string; rooms: number };

export type QuoteDay = {
  date: string;
  title: string;
  description: string | null;
  places: string[];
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

export type QuoteStay = {
  hotelId: string;
  hotel: string;
  stars: number | null;
  roomType: string;
  mealPlan: MealPlan;
  similar: string[]; // other hotels we may use instead
};

// What the customer and sales may see
export type QuotePrice = {
  price: number; // before discount and GST
  discount: number;
  gst: number;
  total: number;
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
  stays: QuoteStay[]; // one for each stop, in the same order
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
