"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { sheetInput } from "@/components/sheet";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { isSameName } from "@/lib/find";
import { plural } from "@/lib/format";
import type { City, DayTemplate, Hotel, Place } from "@/lib/types";

const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

const ErrorText = ({ children }: { children?: string }) =>
  children ? (
    <p role="alert" className="w-full px-1 text-sm font-medium text-danger">
      {children}
    </p>
  ) : null;

type EditorProps = {
  label: string;
  name: string;
  cities?: City[]; // only a place can move to another city
  cityId?: string;
  about?: string | null; // only a place has a text
  onSave: (name: string, cityId?: string, about?: string) => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
};

// Opens in the row itself, so you never lose the place you were looking at
function RowEditor({ label, name, cities, cityId, about, onSave, onDelete, onClose }: EditorProps) {
  const [text, setText] = useState(name);
  const [city, setCity] = useState(cityId);
  const [line, setLine] = useState(about ?? "");
  const [error, setError] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (err) {
      setError(messageOf(err));
      setIsBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => onSave(text.trim(), city, line.trim()));
      }}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="my-1 flex flex-wrap items-center gap-2 rounded-box bg-band p-3"
    >
      <input
        aria-label={label}
        required
        maxLength={100}
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={`${sheetInput} flex-1 basis-52`}
      />
      {cities && (
        <select aria-label="City" value={city} onChange={(event) => setCity(event.target.value)} className={sheetInput}>
          {cities.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      )}
      {about !== undefined && (
        <textarea
          aria-label={`Text about ${name}`}
          placeholder="Two or three sentences about it. The customer reads this in the quote."
          rows={3}
          maxLength={600}
          value={line}
          onChange={(event) => setLine(event.target.value)}
          className={`${sheetInput} field-sizing-content h-auto! w-full py-2.5 leading-normal`}
        />
      )}
      <Button type="submit" variant="primary" disabled={isBusy}>
        Save
      </Button>
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="quiet" disabled={isBusy} className="text-danger! hover:bg-danger-soft!" onClick={() => run(onDelete)}>
        Delete
      </Button>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

type AddLineProps = { label: string; placeholder: string; button: string; onAdd: (name: string) => Promise<void> };

// Type, press Enter, and type the next one
export function AddLine({ label, placeholder, button, onAdd }: AddLineProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const name = text.trim();
    if (!name) return;
    try {
      await onAdd(name);
      setText("");
      setError(undefined);
    } catch (err) {
      setError(messageOf(err));
    }
  }

  return (
    <form onSubmit={add} className="flex flex-wrap items-center gap-2">
      <input
        aria-label={label}
        placeholder={placeholder}
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={`${sheetInput} flex-1 basis-52`}
      />
      <Button type="submit" disabled={!text.trim()}>
        {button}
      </Button>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

type Props = {
  city: City;
  cities: City[];
  places: Place[]; // all places of this city
  shown: Place[]; // the ones that match the search
  hotels: Hotel[]; // of this city
  days: DayTemplate[];
  isOpen: boolean;
  onToggle: () => void;
  reload: () => void;
};

export function CitySection({ city, cities, places, shown, hotels, days, isOpen, onToggle, reload }: Props) {
  const { isAdmin } = useUser();
  const toast = useToast();
  const [editing, setEditing] = useState<string>(); // the id of a place, or of this city
  const close = () => setEditing(undefined);

  // Every change says so, and can be taken back
  function done(message: string, undo: () => Promise<unknown>) {
    close();
    reload();
    toast(message, async () => {
      try {
        await undo();
      } catch (err) {
        toast(messageOf(err));
      }
      reload();
    });
  }

  const daysWith = (place: Place) => days.filter((day) => day.places.some((other) => other.id === place.id));

  async function addPlace(name: string) {
    if (places.some((place) => isSameName(place.name, name))) throw new Error(`${city.name} already has ${name}.`);
    const place = await api<Place>("/places", { method: "POST", body: { name, cityId: city.id } });
    done(`${name} added to ${city.name}`, () => api(`/places/${place.id}`, { method: "DELETE" }));
  }

  async function savePlace(place: Place, name: string, cityId?: string, about?: string) {
    await api(`/places/${place.id}`, { method: "PATCH", body: { name, cityId, about } });
    const before = { name: place.name, cityId: place.cityId, about: place.about };
    done("Saved", () => api(`/places/${place.id}`, { method: "PATCH", body: before }));
  }

  async function deletePlace(place: Place) {
    const used = daysWith(place);
    if (used.length > 0) {
      throw new Error(`${place.name} is used in ${used.map((day) => `“${day.title}”`).join(" and ")}. Take it out of there first.`);
    }
    await api(`/places/${place.id}`, { method: "DELETE" });
    const before = { name: place.name, cityId: place.cityId, about: place.about };
    done(`${place.name} is deleted`, () => api("/places", { method: "POST", body: before }));
  }

  async function saveCity(name: string) {
    await api(`/cities/${city.id}`, { method: "PATCH", body: { name } });
    done("Saved", () => api(`/cities/${city.id}`, { method: "PATCH", body: { name: city.name } }));
  }

  async function deleteCity() {
    const inside = [places.length > 0 && plural(places.length, "place"), hotels.length > 0 && plural(hotels.length, "hotel")].filter(
      Boolean,
    );
    if (inside.length > 0) throw new Error(`${city.name} still has ${inside.join(" and ")}. Delete or move them first.`);
    await api(`/cities/${city.id}`, { method: "DELETE" });
    done(`${city.name} is deleted`, () => api("/cities", { method: "POST", body: { name: city.name } }));
  }

  return (
    <li>
      {editing === city.id ? (
        <RowEditor label="City name" name={city.name} onSave={saveCity} onDelete={deleteCity} onClose={close} />
      ) : (
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={onToggle}
              className="flex min-h-14 w-full items-center gap-2.5 rounded-box px-2 text-left hover:bg-band"
            >
              <ChevronRight aria-hidden className={`size-5 shrink-0 text-primary transition-transform ${isOpen ? "rotate-90" : ""}`} />
              <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
                <span className="text-lg leading-tight font-semibold">{city.name}</span>
                <span className="text-sm text-muted">
                  {plural(places.length, "place")}
                  {hotels.length > 0 && `, ${plural(hotels.length, "hotel")}`}
                </span>
              </span>
            </button>
          </h2>
          {isAdmin && (
            <Button variant="quiet" onClick={() => setEditing(city.id)}>
              Change <span className="sr-only">{city.name}</span>
            </Button>
          )}
        </div>
      )}

      {isOpen && (
        <div className="pb-5 pl-4 sm:pl-10">
          <ul>
            {shown.map((place) => {
              const used = daysWith(place).length;
              return (
                <li key={place.id}>
                  {editing === place.id ? (
                    <RowEditor
                      label="Place name"
                      name={place.name}
                      cities={cities}
                      cityId={place.cityId}
                      about={place.about}
                      onSave={(name, cityId, about) => savePlace(place, name, cityId, about)}
                      onDelete={() => deletePlace(place)}
                      onClose={close}
                    />
                  ) : (
                    <div className="flex min-h-12 items-center gap-3 border-b border-line">
                      <span className="min-w-0 flex-1 py-2">
                        {place.name}
                        {place.about && <span className="block text-sm text-muted">{place.about}</span>}
                      </span>
                      {used > 0 && <span className="hidden text-sm text-muted sm:inline">in {plural(used, "ready-made day")}</span>}
                      {isAdmin && (
                        <Button variant="quiet" className="min-h-10!" onClick={() => setEditing(place.id)}>
                          Change <span className="sr-only">{place.name}</span>
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {/* Hidden while a search leaves out some places, because then the list is only for looking */}
          {isAdmin && shown.length === places.length && (
            <div className="mt-3">
              <AddLine
                label={`Add a place in ${city.name}`}
                placeholder={`Add a place in ${city.name}`}
                button="Add place"
                onAdd={addPlace}
              />
            </div>
          )}
        </div>
      )}
    </li>
  );
}
