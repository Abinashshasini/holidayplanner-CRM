import { z } from "zod";

export const idParamSchema = z.object({ id: z.uuid("Invalid id") });

export const requiredText = (label: string, max = 100) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

// Used with .refine() on every update schema
export const hasAtLeastOneField = (data: object) => Object.keys(data).length > 0;
export const NO_FIELDS_MESSAGE = "Send at least one field to update";
