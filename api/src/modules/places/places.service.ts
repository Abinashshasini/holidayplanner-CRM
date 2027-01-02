import { eq } from "drizzle-orm";
import { db } from "../../db";
import { cities, places } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { CreatePlaceInput, ListPlacesQuery, UpdatePlaceInput } from "./places.validation";

// Every read returns the same shape, with the city's name next to its id
function selectPlaces() {
  return db
    .select({
      id: places.id,
      name: places.name,
      about: places.about,
      cityId: places.cityId,
      city: cities.name,
    })
    .from(places)
    .innerJoin(cities, eq(cities.id, places.cityId));
}

export async function listPlaces(query: ListPlacesQuery) {
  // undefined means "no filter", so all places are returned
  return selectPlaces()
    .where(query.cityId ? eq(places.cityId, query.cityId) : undefined)
    .orderBy(cities.name, places.name);
}

export async function getPlace(id: string) {
  const [place] = await selectPlaces().where(eq(places.id, id));
  if (!place) throw new NotFoundError("Place");
  return place;
}

export async function createPlace(input: CreatePlaceInput) {
  const [created] = await db.insert(places).values(input).returning({ id: places.id });
  return getPlace(created.id);
}

export async function updatePlace(id: string, input: UpdatePlaceInput) {
  const [updated] = await db
    .update(places)
    .set(input)
    .where(eq(places.id, id))
    .returning({ id: places.id });
  if (!updated) throw new NotFoundError("Place");
  return getPlace(updated.id);
}

export async function deletePlace(id: string) {
  const [place] = await db.delete(places).where(eq(places.id, id)).returning();
  if (!place) throw new NotFoundError("Place");
}
