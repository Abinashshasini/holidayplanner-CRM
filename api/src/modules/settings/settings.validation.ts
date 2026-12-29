import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE } from "../../shared/validation";

// Matches the numeric(5, 2) column: 0 to 100, at most 2 decimals
const percent = (label: string) =>
  z
    .number(`${label} must be a number`)
    .min(0, `${label} must be 0 or more`)
    .max(100, `${label} must be 100 or less`)
    .multipleOf(0.01, `${label} can have at most 2 decimals`);

// There is no create schema: the only row is made by the migration
export const updateSettingsSchema = z
  .object({
    marginPercent: percent("Margin percent"),
    gstPercent: percent("GST percent"),
  })
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
