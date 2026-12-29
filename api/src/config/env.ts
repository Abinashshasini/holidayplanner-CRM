import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().default(4000),
});

// Stops the server at startup if something is missing
export const env = envSchema.parse(process.env);
