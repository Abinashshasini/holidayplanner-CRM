import assert from "node:assert/strict";
import { test } from "node:test";
import type { QuoteOption, QuoteStay } from "../quotes/quotes.types";
import { matchStays, plannedStays } from "./bookings.stays";

const stay = (hotel: string): QuoteStay => ({
  hotelId: hotel,
  hotel,
  stars: 3,
  roomType: "Deluxe",
  sleeps: 2,
  mealPlan: "CP",
  rooms: 2,
  extraBeds: 1,
  similar: [],
});
const option = (stays: string[], refresh: string | null) =>
  ({ name: "3 star", description: null, stays: stays.map((hotel) => [stay(hotel)]), refresh: refresh && { ...stay(refresh), rooms: 1, extraBeds: 0 } }) as unknown as QuoteOption;

const quote = {
  startDate: "2026-12-30",
  stops: [
    { cityId: "p", city: "Puri", nights: 2 },
    { cityId: "b", city: "Bhubaneswar", nights: 3 },
  ],
  refresh: null,
  options: [option(["Cheap", "Cheaper"], null), option(["Golden Tree", "The Saaj"], null)],
};

test("each hotel gets its own dates, from the option the customer chose", () => {
  const stays = plannedStays(quote, 1);
  assert.deepEqual(
    stays.map(({ hotel, checkIn, checkOut }) => [hotel, checkIn, checkOut]),
    [
      ["Golden Tree", "2026-12-30", "2027-01-01"],
      ["The Saaj", "2027-01-01", "2027-01-04"],
    ],
  );
});

test("a room to freshen up comes first, for one day and without extra beds", () => {
  const stays = plannedStays({
    ...quote,
    refresh: { cityId: "b", city: "Bhubaneswar", rooms: 1 },
    options: [option(["A", "B"], "Orange")],
  }, 0);
  assert.equal(stays.length, 3);
  const { hotel, checkIn, checkOut, roomLines } = stays[0];
  const [{ rooms, extraBeds }] = roomLines;
  assert.deepEqual([hotel, checkIn, checkOut, rooms, extraBeds], ["Orange", "2026-12-30", "2026-12-30", 1, 0]);
});

test("a changed trip keeps the hotels that stayed the same", () => {
  const before = plannedStays(quote, 1);
  assert.deepEqual(matchStays(before, before), [0, 1]);

  const otherHotel = plannedStays({ ...quote, options: [option(["Golden Tree", "Hotel Orange"], null)] }, 0);
  assert.deepEqual(matchStays(before, otherHotel), [0, -1]);

  // One day later: the hotels must be asked again
  assert.deepEqual(matchStays(before, plannedStays({ ...quote, startDate: "2026-12-31" }, 1)), [-1, -1]);
});

test("a big group in two hotels on the same night gets a stay for each hotel", () => {
  const lines = [
    { ...stay("White Sands"), roomType: "Triple", sleeps: 3, rooms: 4, extraBeds: 0 },
    { ...stay("White Sands"), roomType: "Double, sea view", rooms: 1, extraBeds: 0 },
    { ...stay("Golden Tree"), rooms: 2, extraBeds: 0 },
  ];
  const group = { ...quote, stops: [quote.stops[0]], options: [{ ...option([], null), stays: [lines] }] };
  const stays = plannedStays(group, 0);
  assert.deepEqual(
    stays.map(({ hotel, checkIn, roomLines }) => [hotel, checkIn, roomLines.map((line) => `${line.rooms} ${line.roomType}`)]),
    [
      ["White Sands", "2026-12-30", ["4 Triple", "1 Double, sea view"]],
      ["Golden Tree", "2026-12-30", ["2 Deluxe"]],
    ],
  );
});

test("a night on the train has no hotel, and the next hotel starts one day later", () => {
  const train = {
    ...quote,
    stops: [quote.stops[0], { cityId: null, city: "Night train", nights: 1 }, quote.stops[1]],
    options: [{ ...option([], null), stays: [[stay("A")], [], [stay("B")]] }],
  };
  assert.deepEqual(
    plannedStays(train, 0).map(({ hotel, checkIn, checkOut }) => [hotel, checkIn, checkOut]),
    [
      ["A", "2026-12-30", "2027-01-01"],
      ["B", "2027-01-02", "2027-01-05"],
    ],
  );
});
