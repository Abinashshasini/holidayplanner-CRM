import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

// For columns that can be empty: send null to clear the value
const optionalText = (label: string, max: number) =>
  z
    .string(`${label} must be text`)
    .trim()
    .max(max, `${label} is too long`)
    .nullable()
    .optional();

export const createHotelSchema = z.object({
  cityId: z.uuid("Invalid city id"),
  name: requiredText("Hotel name"),
  address: optionalText("Address", 500),
  mapsUrl: z
    .url({ protocol: /^https$/, error: "Maps URL must be a valid https link" })
    .max(2000, "Maps URL is too long")
    .nullable()
    .optional(),
  phone: optionalText("Phone", 30),
  stars: z
    .int("Stars must be a whole number")
    .min(1, "Stars must be from 1 to 5")
    .max(5, "Stars must be from 1 to 5")
    .nullable()
    .optional(),
  // Rupees per room, per night. Not a percentage.
  margin: z.int32("Margin must be a whole number of rupees").min(0, "Margin cannot be negative").optional(),
  // No .default(): the database sets these, and PATCH must not reset them
  offersRefresh: z.boolean("offersRefresh must be true or false").optional(),
  isActive: z.boolean("isActive must be true or false").optional(),
});

export const updateHotelSchema = createHotelSchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

// Query values are always text, so "true" and "false" are turned into booleans here
const booleanQuery = (label: string) =>
  z
    .enum(["true", "false"], `${label} must be true or false`)
    .transform((value) => value === "true")
    .optional();

// GET /api/hotels?cityId=uuid&isActive=true&offersRefresh=true
export const listHotelsQuerySchema = z.object({
  cityId: z.uuid("Invalid city id").optional(),
  isActive: booleanQuery("isActive"),
  offersRefresh: booleanQuery("offersRefresh"),
});

export type CreateHotelInput = z.infer<typeof createHotelSchema>;
export type UpdateHotelInput = z.infer<typeof updateHotelSchema>;
export type ListHotelsQuery = z.infer<typeof listHotelsQuerySchema>;
