import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

// z.int32() matches the Postgres "integer" column, so a huge number is a 400, not a 500
export const createVehicleSchema = z.object({
  name: requiredText("Vehicle name"),
  seats: z.int32("Seats must be a whole number").positive("Seats must be more than 0"),
  pricePerDay: z
    .int32("Price per day must be a whole number of rupees")
    .positive("Price per day must be more than 0"),
  kmPerDay: z
    .int32("Kilometres per day must be a whole number")
    .positive("Kilometres per day must be more than 0")
    .optional(),
  // No .default(true): the database sets it, and PATCH must not reset it
  isActive: z.boolean("isActive must be true or false").optional(),
});

export const updateVehicleSchema = createVehicleSchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;
