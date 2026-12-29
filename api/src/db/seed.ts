import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { cities, places } from "./schema";

const starterData = [
  {
    city: "Bhubaneswar",
    places: ["Lingaraj Temple", "Khandagiri and Udayagiri Caves", "Dhauli Shanti Stupa", "Nandankanan Zoo"],
  },
  { city: "Puri", places: ["Puri Shree Mandir", "Gundicha Temple", "Blue Flag beach"] },
  { city: "Konark", places: ["Sun Temple", "Chandrabhaga Beach", "Konark Archaeological Museum"] },
  { city: "Cuttack", places: ["Barabati Fort", "Cuttack Chandi Temple", "Netaji Birth Place Museum"] },
  { city: "Chilika", places: ["Satapada", "Kalijai Temple", "Mangalajodi"] },
];

async function seed() {
  for (const item of starterData) {
    await db.insert(cities).values({ name: item.city }).onConflictDoNothing();

    // A skipped insert returns no row, so the id is always read separately
    const [city] = await db
      .select({ id: cities.id })
      .from(cities)
      .where(eq(sql`lower(${cities.name})`, item.city.toLowerCase()));

    const added = await db
      .insert(places)
      .values(item.places.map((name) => ({ cityId: city.id, name })))
      .onConflictDoNothing()
      .returning({ id: places.id });

    console.log(`${item.city}: ${added.length} new places`);
  }
}

// An open connection would keep the script running, so it is closed even after an error
seed().finally(() => db.$client.end());
