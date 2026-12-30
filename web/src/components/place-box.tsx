"use client";

import { MapPin, Plus } from "lucide-react";
import { useId, useState } from "react";
import { isSameName, matches } from "@/lib/find";
import type { Place } from "@/lib/types";
import { useMenu } from "@/lib/use-menu";
import { sheetInput } from "./sheet";

const MOST = 8; // a longer list is hard to read. Typing makes it shorter.

type Props = {
  label: string; // for people who use a screen reader
  placeholder: string;
  places: Place[];
  taken: string[]; // names that are already in the day
  near: string[]; // cities whose places come first, because one day is usually spent in one area
  newHint: string; // what happens with a name we do not know: "as a new place"
  onPick: (place: Place) => void;
  onNew: (name: string) => void;
};

// Type a place and choose it from the list, or use a name that is not in the list yet
export function PlaceBox({ label, placeholder, places, taken, near, newHint, onPick, onNew }: Props) {
  const { ref, isOpen, setIsOpen } = useMenu();
  const listId = useId();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);

  const name = text.trim();
  const isTaken = (other: string) => taken.some((one) => isSameName(one, other));
  const matching = places
    .filter((place) => !isTaken(place.name) && matches(`${place.name} ${place.city}`, name))
    .sort((a, b) => Number(near.includes(b.city)) - Number(near.includes(a.city)));
  const found = matching.slice(0, MOST);
  const isNew = name !== "" && !isTaken(name) && !found.some((place) => isSameName(place.name, name));
  const count = found.length + (isNew ? 1 : 0);

  function pick(index: number) {
    if (index < found.length) onPick(found[index]);
    else if (isNew) onNew(name);
    else return;
    setText("");
    setActive(0);
    setIsOpen(index < found.length); // stays open, ready for the next place
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      if (count > 0) setActive((active + (event.key === "ArrowDown" ? 1 : count - 1)) % count);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (isOpen && count > 0) pick(Math.min(active, count - 1));
    }
  }

  const option = (index: number) => ({
    id: `${listId}-${index}`,
    role: "option",
    "aria-selected": index === active,
    onPointerEnter: () => setActive(index),
    onPointerDown: (event: React.PointerEvent) => event.preventDefault(), // the cursor stays in the box
    onClick: () => pick(index),
    className: `flex min-h-12 cursor-pointer items-center gap-3 rounded-box px-3 py-2 ${index === active ? "bg-band" : ""}`,
  });

  return (
    <div ref={ref} className="relative mt-2">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={isOpen && count > 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        maxLength={100}
        placeholder={placeholder}
        value={text}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onClick={() => setIsOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setActive(0);
          setIsOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={`${sheetInput} w-full`}
      />
      {isOpen && (
        <div className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-96 overflow-y-auto rounded-box bg-white p-1.5 shadow-menu">
          <ul id={listId} role="listbox" aria-label="Places">
            {found.map((place, i) => (
              <li key={place.id} {...option(i)}>
                <MapPin aria-hidden className="size-4.5 shrink-0 text-primary" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">{place.name}</span>
                <span className="text-sm text-muted">{place.city}</span>
              </li>
            ))}
            {isNew && (
              <li {...option(found.length)}>
                <Plus aria-hidden className="size-4.5 shrink-0 text-primary" />
                <span>
                  Add <span className="font-medium">“{name}”</span> {newHint}
                </span>
              </li>
            )}
          </ul>
          {matching.length > MOST && (
            <p className="px-3 pt-2 pb-1.5 text-sm text-muted">Type to find the other {matching.length - MOST} places</p>
          )}
          {count === 0 && (
            <p className="px-3 py-3 text-muted">{name ? "This place is already in the day." : "Type the name of a place."}</p>
          )}
        </div>
      )}
    </div>
  );
}
