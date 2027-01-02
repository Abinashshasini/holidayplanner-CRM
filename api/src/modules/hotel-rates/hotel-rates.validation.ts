import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

export const hotelIdParamSchema = z.object({ hotelId: z.uuid("Invalid hotel id") });

export const rateParamsSchema = z.object({
  hotelId: z.uuid("Invalid hotel id"),
  rateId: z.uuid("Invalid rate id"),
});

export const END_BEFORE_START_MESSAGE = "End date cannot be before start date";

const rateFields = z.object({
  // Trimmed, so "Deluxe " and "Deluxe" are the same room type
  roomType: requiredText("Room type", 50),
  sleeps: z
    .int("Write how many people sleep in the room")
    .min(1, "At least 1 person sleeps in a room")
    .max(12, "At most 12 people sleep in a room")
    .optional(),
  mealPlan: z.enum(["EP", "CP", "MAP", "AP"], "Meal plan must be EP, CP, MAP or AP"),
  // Both dates are part of the season
  startDate: z.iso.date("Start date must be a date like 2026-09-01"),
  endDate: z.iso.date("End date must be a date like 2027-03-31"),
  b2bPrice: z
    .int32("B2B price must be a whole number of rupees")
    .positive("B2B price must be more than 0"),
  extraBedPrice: z
    .int32("Extra bed price must be a whole number of rupees")
    .min(0, "Extra bed price cannot be negative")
    .optional(),
});

// "2026-09-01" style text sorts like a date, so a plain comparison works
export const datesInOrder = (startDate: string, endDate: string) => endDate >= startDate;

export const createRateSchema = rateFields.refine(
  (data) => datesInOrder(data.startDate, data.endDate),
  { message: END_BEFORE_START_MESSAGE, path: ["endDate"] },
);

// Zod refuses .partial() on a refined schema, so the update starts again from rateFields.
// When only one date is sent, the service checks it against the saved one.
export const updateRateSchema = rateFields
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE)
  .refine(
    (data) => !data.startDate || !data.endDate || datesInOrder(data.startDate, data.endDate),
    { message: END_BEFORE_START_MESSAGE, path: ["endDate"] },
  );

export type CreateRateInput = z.infer<typeof createRateSchema>;
export type UpdateRateInput = z.infer<typeof updateRateSchema>;
