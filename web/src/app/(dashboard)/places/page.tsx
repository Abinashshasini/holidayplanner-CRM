"use client";

import { useState } from "react";
import { DataView } from "@/components/list";
import { Finder, Sheet, SheetHeader } from "@/components/sheet";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { isSameName, matches } from "@/lib/find";
import type { City, DayTemplate, Hotel, Place } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AddLine, CitySection } from "./city-section";

export default function PlacesPage() {
  const { isAdmin } = useUser();
  const toast = useToast();
  const cities = useApi<City[]>("/cities");
  const places = useApi<Place[]>("/places");
  const hotels = useApi<Hotel[]>("/hotels");
  const days = useApi<DayTemplate[]>("/day-templates");
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([]); // all closed at first, so every city fits on the screen

  const all = [cities, places, hotels, days];
  const isReady = cities.data && places.data && hotels.data && days.data;
  const state = {
    data: isReady ? { cities: cities.data!, places: places.data!, hotels: hotels.data!, days: days.data! } : undefined,
    error: all.find((part) => part.error)?.error,
    loading: all.some((part) => part.loading),
    reload: () => all.forEach((part) => part.reload()),
  };

  return (
    <Sheet>
      <SheetHeader title="Cities and places" description="Press a city to see its places." />
      <DataView state={state}>
        {(data) => {
          const isSearching = search.trim() !== "";
          const rows = data.cities
            .map((city) => {
              const inCity = data.places.filter((place) => place.cityId === city.id);
              // The name of the city shows all its places. Any other word shows only the places that match.
              return { city, inCity, shown: matches(city.name, search) ? inCity : inCity.filter((place) => matches(place.name, search)) };
            })
            .filter((row) => !isSearching || row.shown.length > 0 || matches(row.city.name, search));

          async function addCity(name: string) {
            if (data.cities.some((city) => isSameName(city.name, name))) throw new Error(`${name} is already in the list.`);
            const city = await api<City>("/cities", { method: "POST", body: { name } });
            setSearch("");
            setOpenIds([...openIds, city.id]); // open, so its first place can be typed at once
            state.reload();
            toast(`${name} added`);
          }

          return (
            <>
              {data.cities.length > 0 && <Finder label="Find a city or a place" value={search} onChange={setSearch} />}
              <ul className="divide-y divide-line">
                {rows.map(({ city, inCity, shown }) => (
                  <CitySection
                    key={city.id}
                    city={city}
                    cities={data.cities}
                    places={inCity}
                    shown={shown}
                    hotels={data.hotels.filter((hotel) => hotel.cityId === city.id)}
                    days={data.days}
                    isOpen={isSearching || openIds.includes(city.id)}
                    onToggle={() => setOpenIds(openIds.includes(city.id) ? openIds.filter((id) => id !== city.id) : [...openIds, city.id])}
                    reload={state.reload}
                  />
                ))}
              </ul>
              {isSearching && rows.length === 0 && <p className="py-8 text-center text-muted">Nothing found. Try another word.</p>}
              {isAdmin && !isSearching && (
                <div className="mt-5">
                  <AddLine label="Add a city" placeholder="Add a city" button="Add city" onAdd={addCity} />
                </div>
              )}
            </>
          );
        }}
      </DataView>
    </Sheet>
  );
}
