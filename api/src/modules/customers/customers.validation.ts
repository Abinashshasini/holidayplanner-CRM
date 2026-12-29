import { z } from "zod";
import { pageSchema } from "../../shared/pagination";
import { emailSchema, phoneSchema } from "../../shared/phone";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

// Also used by enquiries, because a customer is created with their first enquiry
export const customerSchema = z.object({
  name: requiredText("Customer name"),
  phone: phoneSchema,
  email: emailSchema.nullable().optional(),
});

export const updateCustomerSchema = customerSchema
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

// GET /api/customers?search=balraj&page=1&limit=20
export const listCustomersQuerySchema = pageSchema.extend({
  search: z.string("Search must be text").trim().max(100, "Search is too long").optional(),
});

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
