import { z } from "zod";
import { passwordSchema } from "../../shared/password";
import { emailSchema, phoneSchema } from "../../shared/phone";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE, requiredText } from "../../shared/validation";

export const createUserSchema = z.object({
  name: requiredText("Name"),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  role: z.enum(["admin", "sales"], "Role must be admin or sales"),
  address: z
    .string("Address must be text")
    .trim()
    .max(500, "Address is too long")
    .nullable()
    .optional(),
});

// No password here: it has its own route, because it also logs the user out
export const updateUserSchema = createUserSchema
  .omit({ password: true })
  .extend({ isActive: z.boolean("isActive must be true or false") })
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export const resetPasswordSchema = z.object({ newPassword: passwordSchema });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
