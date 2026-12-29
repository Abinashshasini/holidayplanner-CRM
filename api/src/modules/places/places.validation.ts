import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

export const createPlaceSchema = z.object({
  cityId: z.uuid("Invalid city id"),
  name: requiredText("Place name"),
});

export const updatePlaceSchema = createPlaceSchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

// GET /api/places?cityId=uuid
export const listPlacesQuerySchema = z.object({
  cityId: z.uuid("Invalid city id").optional(),
});

export type CreatePlaceInput = z.infer<typeof createPlaceSchema>;
export type UpdatePlaceInput = z.infer<typeof updatePlaceSchema>;
export type ListPlacesQuery = z.infer<typeof listPlacesQuerySchema>;
