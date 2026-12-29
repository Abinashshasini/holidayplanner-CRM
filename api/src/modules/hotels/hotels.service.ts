import { and, eq, getColumns } from "drizzle-orm";
import { db } from "../../db";
import { cities, hotels } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { CreateHotelInput, ListHotelsQuery, UpdateHotelInput } from "./hotels.validation";

// Every read returns all hotel columns plus the city's name
function selectHotels() {
  return db
    .select({ ...getColumns(hotels), city: cities.name })
    .from(hotels)
    .innerJoin(cities, eq(cities.id, hotels.cityId));
}

export async function listHotels(query: ListHotelsQuery) {
  // and() skips the undefined ones, so only the filters that were sent are used
  const filters = and(
    query.cityId ? eq(hotels.cityId, query.cityId) : undefined,
    query.isActive !== undefined ? eq(hotels.isActive, query.isActive) : undefined,
    query.offersRefresh !== undefined ? eq(hotels.offersRefresh, query.offersRefresh) : undefined,
  );
  return selectHotels().where(filters).orderBy(cities.name, hotels.name);
}

export async function getHotel(id: string) {
  const [hotel] = await selectHotels().where(eq(hotels.id, id));
  if (!hotel) throw new NotFoundError("Hotel");
  return hotel;
}

export async function createHotel(input: CreateHotelInput) {
  const [created] = await db.insert(hotels).values(input).returning({ id: hotels.id });
  return getHotel(created.id);
}

export async function updateHotel(id: string, input: UpdateHotelInput) {
  const [updated] = await db
    .update(hotels)
    .set(input)
    .where(eq(hotels.id, id))
    .returning({ id: hotels.id });
  if (!updated) throw new NotFoundError("Hotel");
  return getHotel(updated.id);
}

// No deleteHotel: old quotes will point to hotels, so they are turned off with isActive
