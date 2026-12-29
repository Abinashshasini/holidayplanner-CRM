import { z } from "zod";

// Defaults are safe here, because this is never used with .partial()
export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PageInput = z.infer<typeof pageSchema>;

export const toOffset = ({ page, limit }: PageInput) => (page - 1) * limit;
