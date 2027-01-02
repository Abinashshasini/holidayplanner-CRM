import { z } from "zod";
import { requiredText } from "../../shared/validation";

export const createPackageSchema = z.object({
  quoteId: z.uuid("Invalid quote id"),
  title: requiredText("Package name", 120),
});

export const renamePackageSchema = z.object({ title: requiredText("Package name", 120) });

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
