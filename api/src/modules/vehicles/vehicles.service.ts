import { eq } from "drizzle-orm";
import { db } from "../../db";
import { vehicles } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { CreateVehicleInput, UpdateVehicleInput } from "./vehicles.validation";

export async function listVehicles() {
  return db.select().from(vehicles).orderBy(vehicles.name);
}

export async function getVehicle(id: string) {
  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
  if (!vehicle) throw new NotFoundError("Vehicle");
  return vehicle;
}

export async function createVehicle(input: CreateVehicleInput) {
  const [vehicle] = await db.insert(vehicles).values(input).returning();
  return vehicle;
}

export async function updateVehicle(id: string, input: UpdateVehicleInput) {
  const [vehicle] = await db.update(vehicles).set(input).where(eq(vehicles.id, id)).returning();
  if (!vehicle) throw new NotFoundError("Vehicle");
  return vehicle;
}

// No deleteVehicle: old quotes will point to vehicles, so they are turned off with isActive
