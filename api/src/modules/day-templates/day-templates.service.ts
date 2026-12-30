import { eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { cities, dayTemplatePlaces, dayTemplates, places } from "../../db/schema";
import { NotFoundError } from "../../shared/errors";
import type { CreateDayTemplateInput, UpdateDayTemplateInput } from "./day-templates.validation";

type TemplatePlace = { id: string; name: string; city: string };

// Turns ["a", "b"] into rows with position 1, 2
function toPlaceRows(dayTemplateId: string, placeIds: string[]) {
  return placeIds.map((placeId, i) => ({ dayTemplateId, placeId, position: i + 1 }));
}

// One query for the places of all templates, instead of one query per template
async function getPlacesByTemplate(templateIds: string[]) {
  const byTemplate = new Map<string, TemplatePlace[]>();
  if (templateIds.length === 0) return byTemplate;

  const rows = await db
    .select({
      dayTemplateId: dayTemplatePlaces.dayTemplateId,
      id: places.id,
      name: places.name,
      city: cities.name,
    })
    .from(dayTemplatePlaces)
    .innerJoin(places, eq(places.id, dayTemplatePlaces.placeId))
    .innerJoin(cities, eq(cities.id, places.cityId))
    .where(inArray(dayTemplatePlaces.dayTemplateId, templateIds))
    .orderBy(dayTemplatePlaces.position);

  for (const { dayTemplateId, ...place } of rows) {
    const list = byTemplate.get(dayTemplateId) ?? [];
    list.push(place);
    byTemplate.set(dayTemplateId, list);
  }
  return byTemplate;
}

export async function listDayTemplates() {
  const templates = await db.select().from(dayTemplates).orderBy(dayTemplates.title);
  const placesByTemplate = await getPlacesByTemplate(templates.map((t) => t.id));
  return templates.map((t) => ({ ...t, places: placesByTemplate.get(t.id) ?? [] }));
}

export async function getDayTemplate(id: string) {
  const [template] = await db.select().from(dayTemplates).where(eq(dayTemplates.id, id));
  if (!template) throw new NotFoundError("Day template");
  const placesByTemplate = await getPlacesByTemplate([id]);
  return { ...template, places: placesByTemplate.get(id) ?? [] };
}

export async function createDayTemplate(input: CreateDayTemplateInput) {
  const { placeIds, ...template } = input;

  // Both inserts succeed, or neither is saved
  const id = await db.transaction(async (tx) => {
    const [created] = await tx.insert(dayTemplates).values(template).returning();
    // An insert without rows is an error, so skip it for a day without places
    if (placeIds.length > 0) await tx.insert(dayTemplatePlaces).values(toPlaceRows(created.id, placeIds));
    return created.id;
  });

  return getDayTemplate(id);
}

export async function updateDayTemplate(id: string, input: UpdateDayTemplateInput) {
  const { placeIds, ...template } = input;

  await db.transaction(async (tx) => {
    // Always runs, even with only placeIds: it checks the template exists and bumps updatedAt
    const [updated] = await tx
      .update(dayTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(dayTemplates.id, id))
      .returning({ id: dayTemplates.id });
    if (!updated) throw new NotFoundError("Day template");

    // No placeIds sent means "keep the places as they are"
    if (placeIds) {
      await tx.delete(dayTemplatePlaces).where(eq(dayTemplatePlaces.dayTemplateId, id));
      if (placeIds.length > 0) await tx.insert(dayTemplatePlaces).values(toPlaceRows(id, placeIds));
    }
  });

  return getDayTemplate(id);
}

export async function deleteDayTemplate(id: string) {
  // Its rows in day_template_places go too (ON DELETE CASCADE). The places stay.
  const [template] = await db.delete(dayTemplates).where(eq(dayTemplates.id, id)).returning();
  if (!template) throw new NotFoundError("Day template");
}
