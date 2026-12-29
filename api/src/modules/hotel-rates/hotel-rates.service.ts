import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { hotelRates, hotels } from "../../db/schema";
import { AppError, NotFoundError } from "../../shared/errors";
import {
  datesInOrder,
  END_BEFORE_START_MESSAGE,
  type CreateRateInput,
  type UpdateRateInput,
} from "./hotel-rates.validation";

// Without this, a wrong hotel id would look like a hotel with no rates
async function ensureHotelExists(hotelId: string) {
  const [hotel] = await db.select({ id: hotels.id }).from(hotels).where(eq(hotels.id, hotelId));
  if (!hotel) throw new NotFoundError("Hotel");
}

// Matching both ids means a rate can never be reached through another hotel's URL
const rateOfHotel = (hotelId: string, rateId: string) =>
  and(eq(hotelRates.id, rateId), eq(hotelRates.hotelId, hotelId));

export async function listHotelRates(hotelId: string) {
  await ensureHotelExists(hotelId);
  return db
    .select()
    .from(hotelRates)
    .where(eq(hotelRates.hotelId, hotelId))
    .orderBy(hotelRates.roomType, hotelRates.mealPlan, hotelRates.startDate);
}

export async function createHotelRate(hotelId: string, input: CreateRateInput) {
  await ensureHotelExists(hotelId);
  const [rate] = await db
    .insert(hotelRates)
    .values({ ...input, hotelId })
    .returning();
  return rate;
}

async function getHotelRate(hotelId: string, rateId: string) {
  await ensureHotelExists(hotelId);
  const [rate] = await db.select().from(hotelRates).where(rateOfHotel(hotelId, rateId));
  if (!rate) throw new NotFoundError("Hotel rate");
  return rate;
}

export async function updateHotelRate(hotelId: string, rateId: string, input: UpdateRateInput) {
  const saved = await getHotelRate(hotelId, rateId);

  // PATCH may send only one date, so check it against the saved other date
  const startDate = input.startDate ?? saved.startDate;
  const endDate = input.endDate ?? saved.endDate;
  if (!datesInOrder(startDate, endDate)) {
    throw new AppError(400, "VALIDATION_ERROR", END_BEFORE_START_MESSAGE);
  }

  const [rate] = await db
    .update(hotelRates)
    .set(input)
    .where(rateOfHotel(hotelId, rateId))
    .returning();
  if (!rate) throw new NotFoundError("Hotel rate");
  return rate;
}

export async function deleteHotelRate(hotelId: string, rateId: string) {
  await ensureHotelExists(hotelId);
  const [rate] = await db.delete(hotelRates).where(rateOfHotel(hotelId, rateId)).returning();
  if (!rate) throw new NotFoundError("Hotel rate");
}
