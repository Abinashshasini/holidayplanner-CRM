import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

// The order of the ids is the visiting order. It can be empty: a day of rest has no places.
const placeIdsSchema = z
  .array(z.uuid("Invalid place id"), "placeIds must be a list of place ids")
  .refine((ids) => new Set(ids).size === ids.length, "A place can only be added once");

export const createDayTemplateSchema = z.object({
  title: requiredText("Title", 200),
  description: z
    .string("Description must be text")
    .trim()
    .max(2000, "Description is too long")
    .nullable()
    .optional(),
  placeIds: placeIdsSchema,
});

export const updateDayTemplateSchema = createDayTemplateSchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export type CreateDayTemplateInput = z.infer<typeof createDayTemplateSchema>;
export type UpdateDayTemplateInput = z.infer<typeof updateDayTemplateSchema>;
