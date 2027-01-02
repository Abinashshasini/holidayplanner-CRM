import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

export const createPlaceSchema = z.object({
  cityId: z.uuid("Invalid city id"),
  name: requiredText("Place name"),
  // Printed in the quote under the name. An empty box means no text.
  about: z
    .string("The text must be text")
    .trim()
    .max(600, "Keep the text under 600 letters")
    .transform((text) => text || null)
    .nullable()
    .optional(),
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
