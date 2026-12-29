import { z } from "zod";
import { passwordSchema } from "../../shared/password";
import { emailSchema } from "../../shared/phone";

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string("Password is required").min(1, "Password is required").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string("Current password is required").min(1).max(128),
  newPassword: passwordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
