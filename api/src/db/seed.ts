import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { cities, dayTemplatePlaces, dayTemplates, hotels, places } from "./schema";

const cityPlaces = [
  {
    city: "Bhubaneswar",
    places: [
      "Lingaraj Temple",
      "Mukteswar Temple",
      "Kedargouri Temple",
      "Rajarani Temple",
      "Parshurameswar Temple",
      "Khandagiri and Udayagiri Caves",
      "ISKCON Temple",
      "Odisha State Museum",
      "Tribal Museum",
      "Kalabhoomi",
      "Nandankanan Zoo",
      "Dhauli Shanti Stupa",
    ],
  },
  {
    city: "Puri",
    places: [
      "Puri Shree Mandir",
      "Gundicha Temple",
      "Narendra Pond",
      "Bedi Hanuman Temple",
      "Lokanath Temple",
      "Omkareswar Temple",
      "Shankaracharya Matha",
      "Swargadwar Beach Aarti",
      "Golden Sea Beach",
      "Blue Flag beach",
      "Pipili Applique Market",
      "Raghurajpur Handicraft Village",
      "Sakhigopal Temple",
      "Alarnath Temple",
    ],
  },
  {
    city: "Konark",
    places: [
      "Sun Temple",
      "Ramchandi Temple",
      "Chandrabhaga Beach",
      "Sand Art Museum",
      "Konark Archaeological Museum",
    ],
  },
  { city: "Cuttack", places: ["Barabati Fort", "Cuttack Chandi Temple", "Netaji Birth Place Museum"] },
  {
    city: "Chilika",
    places: [
      "Satapada",
      "Dolphin Point",
      "Sea Mouth",
      "Rajhans Island",
      "Red Crab Island",
      "Kalijai Temple",
      "Mangalajodi",
    ],
  },
];

// Places are in visiting order, and every name must also be in cityPlaces
const templates = [
  {
    title: "Bhubaneswar Local Sightseeing",
    places: [
      "Lingaraj Temple",
      "Mukteswar Temple",
      "Kedargouri Temple",
      "Rajarani Temple",
      "Parshurameswar Temple",
      "Khandagiri and Udayagiri Caves",
      "ISKCON Temple",
      "Odisha State Museum",
      "Tribal Museum",
      "Kalabhoomi",
      "Nandankanan Zoo",
    ],
  },
  {
    title: "Bhubaneswar to Puri",
    places: [
      "Dhauli Shanti Stupa",
      "Pipili Applique Market",
      "Raghurajpur Handicraft Village",
      "Sakhigopal Temple",
    ],
  },
  {
    title: "Puri Local Sightseeing",
    places: [
      "Puri Shree Mandir",
      "Gundicha Temple",
      "Narendra Pond",
      "Bedi Hanuman Temple",
      "Lokanath Temple",
      "Omkareswar Temple",
      "Shankaracharya Matha",
      "Swargadwar Beach Aarti",
      "Golden Sea Beach",
      "Blue Flag beach",
    ],
  },
  { title: "Puri to Chilika", places: ["Alarnath Temple"] },
  {
    title: "Chilika Lake (Satapada) Sightseeing",
    places: ["Dolphin Point", "Sea Mouth", "Rajhans Island", "Red Crab Island"],
  },
  {
    title: "Konark Sightseeing",
    places: ["Sun Temple", "Ramchandi Temple", "Chandrabhaga Beach", "Sand Art Museum"],
  },
];

type SeedHotel = {
  name: string;
  stars: number;
  address?: string;
  onMaps?: false; // the hotel could not be found, so it gets no map link
};

const cityHotels: { city: string; hotels: SeedHotel[] }[] = [
  {
    city: "Bhubaneswar",
    hotels: [
      { name: "Royal Heritage", stars: 2 }, // listings disagree on the address
      { name: "SSJ Premium", stars: 2, address: "Plot No. 365/2073/2863, Patrapada, Khandagiri, Bhubaneswar" },
      { name: "Hotel The Sutrupti", stars: 2, address: "Chhaya Complex, Unit 4, Bhubaneswar 751001" },
      { name: "Basturika Eco Retreat", stars: 2, onMaps: false },

      { name: "The Saaj Premium", stars: 3, address: "Plot No. 25, Old Station Road, Chintamaniswar, Laxmisagar, Bhubaneswar 751006" },
      { name: "The Saffron Hotel", stars: 3, address: "33 Ashok Nagar, near Railway Station, Bhubaneswar 751009" },
      { name: "Hotel Orange", stars: 3, address: "Plot No. 285, Budheswari Colony, Laxmisagar, Bhubaneswar 751006" },
      { name: "Cozzet Victoria", stars: 3, address: "2282/2851 Buddha Nagar, Cuttack Road, Laxmisagar, Bhubaneswar 751006" },
      { name: "Hotel Karisma Premium", stars: 3, address: "HIG 3, Gangadhar Meher Nagar, Jaydev Vihar, Bhubaneswar 751013" },

      { name: "Prachi Sarovar Premiere", stars: 4, address: "Plot No. 1-5, NH 16, Khandagiri, Bhubaneswar 751030" },
      { name: "Swosti Premium", stars: 4, address: "P-1, Jaydev Vihar, Bhubaneswar 751013" },
      { name: "IRA by Orchid", stars: 4, address: "A/19, Cuttack-Puri Road, Laxmisagar, Bhubaneswar 751006" },
      { name: "The HHI", stars: 4, address: "A-112, Kharvel Nagar, Unit 3, Janpath, Bhubaneswar 751001" },
      { name: "Fortune Park Sishmo", stars: 4, address: "86/A-1, Gautam Nagar, Bhubaneswar 751014" },
      { name: "Lemon Tree Premier", stars: 4, address: "Plot No. B/1334, Maitree Vihar Road, Chandrasekharpur, Bhubaneswar 751023" },
    ],
  },
  {
    city: "Puri",
    hotels: [
      { name: "Royal Beach Inn", stars: 2, address: "New Marine Drive Road, Sipasarubali, Puri 752001" },
      { name: "Palette Shree Jagannath", stars: 2, address: "Dhol Panda Mauza, near Light House, Puri 752001" },
      { name: "Silicon Inn", stars: 2, address: "Baliapanda Road, Baliapanda Housing Board Colony, Puri 752001" },
      { name: "SG Palace", stars: 2, address: "Baliapanda Road, Baliapanda Housing Board Colony, Puri 752001" },

      { name: "JS Hotel", stars: 3, address: "New Marine Drive Road, Baliapanda Housing Board Colony, Puri" },
      { name: "Durene Beach Resort", stars: 3, address: "New Marine Drive Road, Baliapanda, Puri 752001" },
      { name: "Hotel Golden Tree", stars: 3, address: "Sea Beach Road, Bali Nolia Sahi, Puri 752001" },
      { name: "Camellia Hotel", stars: 3 }, // listings disagree on the address
      { name: "Hotel New Beach Resort", stars: 3, address: "Kalinga Vihar Chhak, Sipasarubali, Baliapanda, Puri 752001" },
      { name: "The Prestige Hotel", stars: 3, address: "Sterling Road, behind Fortune Hotel, Sipasarubali, Puri 752001" },
      { name: "Canvas Beach Hotel", stars: 3, address: "308, Sipasarubali, Baliapanda, Puri 752001" },
      { name: "Hotel Coral Crest", stars: 3 }, // listings disagree on the address
      { name: "The Bay Suites", stars: 3 }, // several hotels in Puri use this name

      { name: "Regenta Central", stars: 4, address: "New Marine Drive Road, Sipasarubali, Baliapanda, Puri" },
      { name: "Swosti Premium Beach Resort", stars: 4, address: "New Marine Drive Road, Sipasarubali, Baliapanda, Puri 752001" },
      { name: "Hotel White Sands", stars: 4, address: "New Marine Drive Road, Baliapanda Housing Board Colony, Puri 752001" },
      { name: "Empires Hotel", stars: 4, address: "New Marine Drive Road, Sipasarubali, Baliapanda, Puri 752001" },
      { name: "Sterling Puri", stars: 4, address: "Plot No. 255/2 and 255/3, Sipasarubali, Baliapanda, Puri" },
    ],
  },
];

// Opens Google Maps with a search for the hotel, not a fixed pin
function mapsSearchUrl(hotel: string, city: string) {
  const params = new URLSearchParams({ api: "1", query: `${hotel}, ${city}, Odisha` });
  return `https://www.google.com/maps/search/?${params}`;
}

function getId(ids: Map<string, string>, name: string) {
  const id = ids.get(name);
  if (!id) throw new Error(`"${name}" is missing from the seed data`);
  return id;
}

// Safe to run again: rows that already exist are left as they are
async function seed() {
  await db.transaction(async (tx) => {
    const cityIds = new Map<string, string>();
    const placeIds = new Map<string, string>();

    for (const item of cityPlaces) {
      await tx.insert(cities).values({ name: item.city }).onConflictDoNothing();

      // A skipped insert returns no row, so ids are always read separately
      const [city] = await tx
        .select({ id: cities.id })
        .from(cities)
        .where(eq(sql`lower(${cities.name})`, item.city.toLowerCase()));
      cityIds.set(item.city, city.id);

      const added = await tx
        .insert(places)
        .values(item.places.map((name) => ({ cityId: city.id, name })))
        .onConflictDoNothing()
        .returning({ id: places.id });

      const saved = await tx
        .select({ id: places.id, name: places.name })
        .from(places)
        .where(eq(places.cityId, city.id));
      for (const place of saved) {
        if (item.places.includes(place.name)) placeIds.set(place.name, place.id);
      }

      console.log(`${item.city}: ${added.length} new places`);
    }

    for (const item of cityHotels) {
      const cityId = getId(cityIds, item.city);
      const added = await tx
        .insert(hotels)
        .values(
          item.hotels.map(({ name, stars, address, onMaps }) => ({
            cityId,
            name,
            stars,
            address,
            mapsUrl: onMaps === false ? null : mapsSearchUrl(name, item.city),
          })),
        )
        .onConflictDoNothing()
        .returning({ id: hotels.id });

      console.log(`${item.city}: ${added.length} new hotels`);
    }

    let newTemplates = 0;
    for (const item of templates) {
      // Titles are not unique in the database, so check before adding
      const [existing] = await tx
        .select({ id: dayTemplates.id })
        .from(dayTemplates)
        .where(eq(dayTemplates.title, item.title));
      if (existing) continue;

      const [template] = await tx
        .insert(dayTemplates)
        .values({ title: item.title })
        .returning({ id: dayTemplates.id });
      await tx.insert(dayTemplatePlaces).values(
        item.places.map((name, index) => ({
          dayTemplateId: template.id,
          placeId: getId(placeIds, name),
          position: index + 1,
        })),
      );
      newTemplates++;
    }
    console.log(`${newTemplates} new day templates`);
  });
}

// An open connection would keep the script running, so it is closed even after an error
seed().finally(() => db.$client.end());
