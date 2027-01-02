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
  sleeps: 2,
  mealPlan: "CP",
  startDate: "2026-12-01",
  endDate: "2026-12-24",
  b2bPrice: 2500,
  extraBedPrice: 700,
  ...values,
});

const carOnly = (pricePerDay: number) => ({
  stays: [],
  vehicle: { pricePerDay, days: 1, count: 1 },
  marginPercent: 0,
  gstPercent: 5,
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
    { roomType: "Deluxe", sleeps: 2, mealPlan: "CP" },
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
    roundTo: null,
    discount: 1000,
  });

  // 10900 + 800 + 16000 = 27700, and 10% of it is 2770
  assert.deepEqual(result.costs, {
    hotelCost: 10900,
    hotelMargin: 800,
    vehicleCost: 16000,
    percentMargin: 2770,
    profit: 2618, // 29518 without GST, minus the costs of 10900 and 16000
  });
  // 30470 + 5% GST is 31994. After the discount it is 30994, and 29518 of that is without GST.
  assert.deepEqual(result.price, {
    calculated: 31994,
    quoted: 31994,
    discount: 1000,
    gst: 1476,
    total: 30994,
  });
});

test("margin and extra beds are counted for the right number of rooms", () => {
  const { costs } = calculatePrice({
    stays: [{ nights: [rate({}), rate({})], hotelMargin: 300, rooms: 3, extraBeds: 2 }],
    vehicle: null,
    marginPercent: 0,
    gstPercent: 0,
    roundTo: null,
    discount: 0,
  });
  assert.equal(costs.hotelCost, 2 * (3 * 2500 + 2 * 700));
  assert.equal(costs.hotelMargin, 2 * 3 * 300);
  assert.equal(costs.vehicleCost, 0);
});

test("a discount can never be more than the price", () => {
  const input = { ...carOnly(1000), roundTo: null };
  assert.equal(calculatePrice({ ...input, discount: 1050 }).price.total, 0);
  assert.throws(() => calculatePrice({ ...input, discount: 1051 }), RangeError);
});

test("46,000 is rounded up to 49,000, and the discount comes off 49,000", () => {
  const { price, costs } = calculatePrice({ ...carOnly(43810), roundTo: 49000, discount: 2000 });
  // 43810 + 5% is 46000.5. The customer pays exactly 47000, and 44762 of it is without GST.
  assert.deepEqual(price, { calculated: 46001, quoted: 49000, discount: 2000, gst: 2238, total: 47000 });
  assert.equal(costs.profit, 44762 - 43810);
});

test("rounding never makes the price lower", () => {
  const { price } = calculatePrice({ ...carOnly(50000), roundTo: 49000, discount: 0 });
  assert.equal(price.quoted, 52500);
});

test("without rounding or discount, GST is exactly the percent on top", () => {
  for (let amount = 1; amount < 60_000; amount += 7) {
    const { price } = calculatePrice({ ...carOnly(amount), roundTo: null, discount: 0 });
    assert.equal(price.gst, percentOf(amount, 5));
    assert.equal(price.total, amount + price.gst);
  }
});

test("percentages with decimals round to whole rupees", () => {
  assert.equal(percentOf(1000, 12.35), 124); // 123.5
  assert.equal(percentOf(100, 1.15), 1);
  assert.equal(maxDiscountFor(9999, 5), 499); // 499.95 rounds down, so the limit is never passed
});
