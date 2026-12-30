"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { PlaceBox } from "@/components/place-box";
import { sheetInput } from "@/components/sheet";
import { api } from "@/lib/api";
import { isSameName } from "@/lib/find";
import type { City, Place } from "@/lib/types";
import type { DayPlace } from "./use-day";

type NewPlaceProps = { name: string; cities: City[]; onAdded: (place: Place) => void; onCancel: () => void };

// Asks the one thing we do not know about a new place: its city. The city can be new too.
function NewPlace({ name, cities, onAdded, onCancel }: NewPlaceProps) {
  const [cityName, setCityName] = useState("");
  const [error, setError] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  async function add(chosen?: City) {
    setIsBusy(true);
    setError(undefined);
    try {
      const known = chosen ?? cities.find((city) => isSameName(city.name, cityName));
      const city = known ?? (await api<City>("/cities", { method: "POST", body: { name: cityName.trim() } }));
      onAdded(await api<Place>("/places", { method: "POST", body: { name, cityId: city.id } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setIsBusy(false);
    }
  }

  return (
    <section aria-label="New place" className="mt-2 rounded-box bg-primary-soft p-5 ring-1 ring-primary/35">
      <h3 className="text-lg font-semibold">Which city is “{name}” in?</h3>
      {cities.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {cities.map((city) => (
            <Button key={city.id} disabled={isBusy} onClick={() => add(city)}>
              {city.name}
            </Button>
          ))}
        </div>
      )}
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          aria-label="Name of a new city"
          placeholder={cities.length > 0 ? "Not here? Type the city" : "Type the city"}
          value={cityName}
          onChange={(event) => setCityName(event.target.value)}
          autoFocus={cities.length === 0}
          className={`${sheetInput} flex-1 basis-52`}
        />
        <Button type="submit" variant="primary" disabled={isBusy || !cityName.trim()}>
          Add this city
        </Button>
        <Button variant="quiet" onClick={onCancel}>
          Cancel
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

type Props = {
  chosen: DayPlace[];
  places: Place[];
  cities: City[];
  onAdd: (place: DayPlace) => void;
  onCreated: () => void; // there is a new place, and maybe a new city
};

// Type a place. Choose it from the list, or make it when we do not have it yet.
export function AddPlace({ chosen, places, cities, onAdd, onCreated }: Props) {
  const [newName, setNewName] = useState<string>();
  const near = chosen.map((place) => place.city);

  if (newName) {
    return (
      <NewPlace
        name={newName}
        cities={[...cities].sort((a, b) => Number(near.includes(b.name)) - Number(near.includes(a.name)))}
        onCancel={() => setNewName(undefined)}
        onAdded={(place) => {
          setNewName(undefined);
          onAdd(place);
          onCreated();
        }}
      />
    );
  }

  return (
    <PlaceBox
      label="Add a place"
      placeholder={chosen.length === 0 ? "Type a place, like Konark Sun Temple" : "Add another place"}
      places={places}
      taken={chosen.map((place) => place.name)}
      near={near}
      newHint="as a new place"
      onPick={onAdd}
      onNew={setNewName}
    />
  );
}
