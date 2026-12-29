import { eq } from "drizzle-orm";
import { db } from "../../db";
import { cities } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { CreateCityInput, UpdateCityInput } from "./cities.validation";

export async function listCities() {
  return db.select().from(cities).orderBy(cities.name);
}

export async function getCity(id: string) {
  const [city] = await db.select().from(cities).where(eq(cities.id, id));
  if (!city) throw new NotFoundError("City");
  return city;
}

export async function createCity(input: CreateCityInput) {
  const [city] = await db.insert(cities).values(input).returning();
  return city;
}

export async function updateCity(id: string, input: UpdateCityInput) {
  const [city] = await db.update(cities).set(input).where(eq(cities.id, id)).returning();
  if (!city) throw new NotFoundError("City");
  return city;
}

export async function deleteCity(id: string) {
  const [city] = await db.delete(cities).where(eq(cities.id, id)).returning();
  if (!city) throw new NotFoundError("City");
}
