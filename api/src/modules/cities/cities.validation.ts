import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

export const createCitySchema = z.object({
  name: requiredText("City name"),
});

export const updateCitySchema = createCitySchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export type CreateCityInput = z.infer<typeof createCitySchema>;
export type UpdateCityInput = z.infer<typeof updateCitySchema>;
