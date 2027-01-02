import { ArrowDown, ArrowUp } from "lucide-react";
import type { DayPlace } from "./use-day";

type Props = { places: DayPlace[]; onChange?: (places: DayPlace[]) => void }; // without onChange you can only read it

const arrow = "grid size-10 place-items-center rounded-box hover:bg-band disabled:text-line disabled:hover:bg-transparent";

// The order here is the order of the visit
export function PlaceList({ places, onChange }: Props) {
  function swap(index: number, other: number) {
    const next = [...places];
    [next[index], next[other]] = [next[other], next[index]];
    onChange?.(next);
  }

  return (
    <ol className="divide-y divide-line">
      {places.map((place, i) => (
        <li key={place.id} className="flex flex-wrap items-center gap-x-3 py-2">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-band text-sm font-medium">
            {i + 1}
          </span>
          <span className="min-w-40 flex-1">
            {place.name} <span className="ml-1 text-sm text-muted">{place.city}</span>
          </span>
          {onChange && (
            <span className="ml-auto flex items-center">
              <button
                type="button"
                title="Move up"
                aria-label={`Move ${place.name} up`}
                disabled={i === 0}
                onClick={() => swap(i, i - 1)}
                className={arrow}
              >
                <ArrowUp className="size-4.5" />
              </button>
              <button
                type="button"
                title="Move down"
                aria-label={`Move ${place.name} down`}
                disabled={i === places.length - 1}
                onClick={() => swap(i, i + 1)}
                className={arrow}
              >
                <ArrowDown className="size-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(places.filter((other) => other.id !== place.id))}
                className="h-10 rounded-box px-3 text-sm font-medium text-muted hover:bg-danger-soft hover:text-danger"
              >
                Remove <span className="sr-only">{place.name}</span>
              </button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
