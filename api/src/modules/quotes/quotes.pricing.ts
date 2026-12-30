import type { QuoteCosts, QuotePrice } from "./quotes.types";

// Pure functions: no database and no request in here.
// The same input always gives the same price, which makes them easy to test.

export type MealPlan = "EP" | "CP" | "MAP" | "AP";

export type Rate = {
  roomType: string;
  mealPlan: MealPlan;
  startDate: string;
  endDate: string; // the last night, included
  b2bPrice: number;
  extraBedPrice: number;
};

export type PricedStay = {
  nights: { b2bPrice: number; extraBedPrice: number }[];
  hotelMargin: number; // rupees per room, per night
  rooms: number;
  extraBeds: number;
};

export type PriceInput = {
  stays: PricedStay[];
  vehicle: { pricePerDay: number; days: number; count: number } | null;
  marginPercent: number;
  gstPercent: number;
  discount: number;
};

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export const listNights = (startDate: string, nights: number) =>
  Array.from({ length: nights }, (_, i) => addDays(startDate, i));

const sameRoom = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Dates like "2026-12-21" sort correctly as plain text
export const findRate = (rates: Rate[], roomType: string, mealPlan: MealPlan, night: string) =>
  rates.find(
    (rate) =>
      sameRoom(rate.roomType, roomType) &&
      rate.mealPlan === mealPlan &&
      rate.startDate <= night &&
      night <= rate.endDate,
  );

// The rooms that have a price for every night, not just the first one
export function findBookableRooms(rates: Rate[], nights: string[]) {
  const rooms = new Map<string, { roomType: string; mealPlan: MealPlan }>();
  for (const { roomType, mealPlan } of rates) {
    const key = `${roomType.trim().toLowerCase()}|${mealPlan}`;
    if (rooms.has(key)) continue;
    if (nights.every((night) => findRate(rates, roomType, mealPlan, night))) {
      rooms.set(key, { roomType, mealPlan });
    }
  }
  return [...rooms.values()];
}

// 12.34% becomes the whole number 1234, because 0.1 + 0.2 is not exactly 0.3 in JavaScript
export const percentOf = (amount: number, percent: number) =>
  Math.round((amount * Math.round(percent * 100)) / 10_000);

export const maxDiscountFor = (price: number, percent: number) =>
  Math.floor((price * Math.round(percent * 100)) / 10_000);

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

// 1. Hotel cost + rupee margin per room, per night
// 2. + car
// 3. + percent margin on all of it   = price
// 4. - discount
// 5. + GST                           = total
export function calculatePrice(input: PriceInput): { price: QuotePrice; costs: QuoteCosts } {
  const { stays, vehicle, marginPercent, gstPercent, discount } = input;

  const hotelCost = sum(
    stays.flatMap(({ nights, rooms, extraBeds }) =>
      nights.map((night) => night.b2bPrice * rooms + night.extraBedPrice * extraBeds),
    ),
  );
  const hotelMargin = sum(stays.map((stay) => stay.hotelMargin * stay.rooms * stay.nights.length));
  const vehicleCost = vehicle ? vehicle.pricePerDay * vehicle.days * vehicle.count : 0;
  const percentMargin = percentOf(hotelCost + hotelMargin + vehicleCost, marginPercent);

  const price = hotelCost + hotelMargin + vehicleCost + percentMargin;
  if (discount > price) throw new RangeError("The discount is bigger than the price");

  const gst = percentOf(price - discount, gstPercent);
  return {
    price: { price, discount, gst, total: price - discount + gst },
    costs: {
      hotelCost,
      hotelMargin,
      vehicleCost,
      percentMargin,
      profit: hotelMargin + percentMargin - discount,
    },
  };
}
