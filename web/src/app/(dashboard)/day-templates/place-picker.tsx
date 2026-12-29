"use client";

import { Button } from "@/components/button";
import type { Place } from "@/lib/types";

type Props = { places: Place[]; value: string[]; onChange: (ids: string[]) => void };

// The order of the list is the order of the visit
export function PlacePicker({ places, value, onChange }: Props) {
  const remaining = places.filter((place) => !value.includes(place.id));

  function moveUp(index: number) {
    const next = [...value];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onChange(next);
  }

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">Places, in visiting order</legend>
      {value.length > 0 && (
        <ol className="mb-2 divide-y divide-line rounded-md border border-line">
          {value.map((id, index) => {
            const place = places.find((p) => p.id === id);
            return (
              <li key={id} className="flex items-center gap-3 px-3 py-1 text-sm">
                <span className="w-4 text-muted tabular-nums">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  {place?.name} <span className="text-muted">{place?.city}</span>
                </span>
                {index > 0 && (
                  <Button variant="quiet" aria-label={`Move ${place?.name} up`} onClick={() => moveUp(index)}>
                    Move up
                  </Button>
                )}
                <Button
                  variant="quiet"
                  aria-label={`Remove ${place?.name}`}
                  onClick={() => onChange(value.filter((v) => v !== id))}
                >
                  Remove
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      <select
        aria-label="Add a place"
        value=""
        onChange={(event) => onChange([...value, event.target.value])}
        className="w-full rounded-md border border-line bg-white px-3 py-2 text-sm"
      >
        <option value="" disabled>
          Add a place…
        </option>
        {remaining.map((place) => (
          <option key={place.id} value={place.id}>
            {place.city}: {place.name}
          </option>
        ))}
      </select>
    </fieldset>
  );
}
