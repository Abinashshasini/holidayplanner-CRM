import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  calculatePrice,
  findBookableRooms,
  findRate,
  listNights,
  maxDiscountFor,
  percentOf,
  type Rate,
} from "./quotes.pricing";

const rate = (values: Partial<Rate>): Rate => ({
  roomType: "Deluxe",
  mealPlan: "CP",
  startDate: "2026-12-01",
  endDate: "2026-12-24",
  b2bPrice: 2500,
  extraBedPrice: 700,
  ...values,
});

const christmas = rate({ startDate: "2026-12-25", endDate: "2027-01-05", b2bPrice: 4500 });

test("dates move across a month and a leap year", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  // Check-in on the 21st for 2 nights means the 21st and the 22nd, not the 23rd
  assert.deepEqual(listNights("2026-12-21", 2), ["2026-12-21", "2026-12-22"]);
});

test("the season is chosen night by night, and its last night counts", () => {
  const rates = [rate({}), christmas];
  assert.equal(findRate(rates, "Deluxe", "CP", "2026-12-24")?.b2bPrice, 2500);
  assert.equal(findRate(rates, "Deluxe", "CP", "2026-12-25")?.b2bPrice, 4500);
  assert.equal(findRate(rates, " deluxe", "CP", "2026-12-25")?.b2bPrice, 4500);
  assert.equal(findRate(rates, "Deluxe", "MAP", "2026-12-25"), undefined);
});

test("a room is offered only when every night has a price", () => {
  const nights = listNights("2026-12-24", 2);
  assert.deepEqual(findBookableRooms([rate({})], nights), []);
  assert.deepEqual(findBookableRooms([rate({}), christmas], nights), [
    { roomType: "Deluxe", mealPlan: "CP" },
  ]);
});

test("a full trip, worked out by hand", () => {
  const result = calculatePrice({
    stays: [
      // 2 nights, 1 room, 1 extra bed: 2 x (2500 + 700) = 6400, margin 2 x 300 = 600
      { nights: [rate({}), rate({})], hotelMargin: 300, rooms: 1, extraBeds: 1 },
      // 1 night, 1 room, no extra bed: 4500, margin 200
      { nights: [christmas], hotelMargin: 200, rooms: 1, extraBeds: 0 },
    ],
    vehicle: { pricePerDay: 4000, days: 4, count: 1 }, // 16000
    marginPercent: 10,
    gstPercent: 5,
    discount: 1000,
  });

  // 10900 + 800 + 16000 = 27700, and 10% of it is 2770
  assert.deepEqual(result.costs, {
    hotelCost: 10900,
    hotelMargin: 800,
    vehicleCost: 16000,
    percentMargin: 2770,
    profit: 2570, // 800 + 2770 - 1000
  });
  // GST is on the price after the discount: 5% of 29470 is 1473.5, which rounds to 1474
  assert.deepEqual(result.price, { price: 30470, discount: 1000, gst: 1474, total: 30944 });
});

test("margin and extra beds are counted for the right number of rooms", () => {
  const { costs } = calculatePrice({
    stays: [{ nights: [rate({}), rate({})], hotelMargin: 300, rooms: 3, extraBeds: 2 }],
    vehicle: null,
    marginPercent: 0,
    gstPercent: 0,
    discount: 0,
  });
  assert.equal(costs.hotelCost, 2 * (3 * 2500 + 2 * 700));
  assert.equal(costs.hotelMargin, 2 * 3 * 300);
  assert.equal(costs.vehicleCost, 0);
});

test("a discount can never be more than the price", () => {
  const input = { stays: [], vehicle: { pricePerDay: 1000, days: 1, count: 1 }, marginPercent: 0, gstPercent: 5 };
  assert.equal(calculatePrice({ ...input, discount: 1000 }).price.total, 0);
  assert.throws(() => calculatePrice({ ...input, discount: 1001 }), RangeError);
});

test("percentages with decimals round to whole rupees", () => {
  assert.equal(percentOf(1000, 12.35), 124); // 123.5
  assert.equal(percentOf(100, 1.15), 1);
  assert.equal(maxDiscountFor(9999, 5), 499); // 499.95 rounds down, so the limit is never passed
});
