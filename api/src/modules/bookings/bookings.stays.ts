import { addDays } from "../quotes/quotes.pricing";
import type { QuoteOption, QuoteRefresh, QuoteStay, QuoteStop, RoomLine } from "../quotes/quotes.types";

// Pure functions: no database in here, so they are easy to test.

type Quote = {
  startDate: string;
  stops: QuoteStop[];
  refresh: QuoteRefresh | null;
  options: QuoteOption[];
};

const toRoomLine = ({ roomType, sleeps, mealPlan, rooms, extraBeds }: QuoteStay): RoomLine => ({
  roomType,
  sleeps,
  mealPlan,
  rooms,
  extraBeds,
});

// The hotels the customer said yes to, each with its own dates and all its rooms.
// A big group can sleep in two hotels on the same night. Each hotel needs its own voucher.
export function plannedStays(quote: Quote, optionIndex: number) {
  const option = quote.options[optionIndex];
  let checkIn = quote.startDate;

  const stays = quote.stops.flatMap(({ cityId, city, nights }, i) => {
    const checkOut = addDays(checkIn, nights);
    const dates = { checkIn, checkOut };
    checkIn = checkOut; // the next hotel starts when this one ends
    if (cityId === null) return []; // a night on the train

    const lines = option.stays[i];
    return [...new Set(lines.map((line) => line.hotelId))].map((hotelId) => {
      const inHotel = lines.filter((line) => line.hotelId === hotelId);
      return { cityId, city, hotelId, hotel: inHotel[0].hotel, ...dates, roomLines: inHotel.map(toRoomLine) };
    });
  });

  if (quote.refresh && option.refresh) {
    const { cityId, city } = quote.refresh;
    const { hotelId, hotel } = option.refresh;
    // A few hours on the first day, before the real check-in
    const day = { checkIn: quote.startDate, checkOut: quote.startDate };
    stays.unshift({ cityId, city, hotelId, hotel, ...day, roomLines: [toRoomLine(option.refresh)] });
  }
  return stays;
}

export type PlannedStay = ReturnType<typeof plannedStays>[number];

// Both are made by the function above, so their keys are in the same order
const isSame = (a: PlannedStay, b: PlannedStay) => JSON.stringify(a) === JSON.stringify(b);

// When the customer changes the trip, a hotel that is the same in the old and the new version
// keeps its row: maybe that hotel said yes already. For each new stay: the old index, or -1.
export function matchStays(before: PlannedStay[], after: PlannedStay[]) {
  const used = new Set<number>();
  return after.map((stay) => {
    const index = before.findIndex((old, i) => !used.has(i) && isSame(old, stay));
    if (index >= 0) used.add(index);
    return index;
  });
}
