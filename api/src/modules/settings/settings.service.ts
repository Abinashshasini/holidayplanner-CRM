import { eq } from "drizzle-orm";
import { db } from "../../db";
import { settings } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { UpdateSettingsInput } from "./settings.validation";

// The table has exactly one row, created by the admin_extras migration
const SETTINGS_ID = 1;

export async function getSettings() {
  const [row] = await db.select().from(settings).where(eq(settings.id, SETTINGS_ID));
  // Only happens if the migration was not run
  if (!row) throw new NotFoundError("Settings");
  return row;
}

export async function updateSettings(input: UpdateSettingsInput) {
  const [row] = await db
    .update(settings)
    .set(input)
    .where(eq(settings.id, SETTINGS_ID))
    .returning();
  if (!row) throw new NotFoundError("Settings");
  return row;
}
