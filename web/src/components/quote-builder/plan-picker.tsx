"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { plural } from "@/lib/format";
import { planFor, type DayDraft } from "@/lib/quote-draft";
import type { DayTemplate } from "@/lib/types";

const MOST = 4; // enough to choose from at a glance

type Props = {
  days: DayDraft[];
  index: number;
  cities: string[]; // where they wake up and where they sleep on this day
  templates: DayTemplate[];
  onChoose: (template: DayTemplate) => void;
  onWrite: (title: string) => void;
};

// Says before the click what will happen
function hintOf(days: DayDraft[], index: number, template: DayTemplate) {
  const { places, total, shareWith } = planFor(days, index, template);
  if (total === 0) return "No places";
  if (shareWith !== undefined) return places.length > 0 ? `Share it with Day ${shareWith + 1}` : `Already on Day ${shareWith + 1}`;
  return places.length === total ? plural(total, "place") : `The other ${plural(places.length, "place")}`;
}

// Ready-made days as buttons. The ones in this city come first, so the right one is usually in view.
export function PlanPicker({ days, index, cities, templates, onChoose, onWrite }: Props) {
  const [showsAll, setShowsAll] = useState(false);
  const nearPlaces = (template: DayTemplate) => template.places.filter((place) => cities.includes(place.city)).length;
  const isNear = (template: DayTemplate) => nearPlaces(template) > 0;
  const isTravelDay = new Set(cities).size > 1;
  // A higher score comes first
  const score = (template: DayTemplate) => {
    const { places, total, shareWith } = planFor(days, index, template);
    // Going from one city to the next: a plan with places in both is made for this
    if (isTravelDay && cities.every((city) => template.places.some((place) => place.city === city))) return 4;
    // Started on another day: they usually want the rest here
    if (shareWith === undefined && places.length < total) return 3;
    // Nothing is left of it, but on a full day in the same city it can still be shared
    if (shareWith !== undefined) return places.length === 0 ? -1 : isTravelDay || index === days.length - 1 ? 0.1 : 2;
    return total === 0 ? 0 : nearPlaces(template) / total; // how much of it is in these cities
  };
  const sorted = [...templates].sort((a, b) => score(b) - score(a) || nearPlaces(b) - nearPlaces(a));
  const near = sorted.filter(isNear).length;
  const shown = showsAll ? sorted : sorted.slice(0, Math.min(MOST, near || MOST));
  const quick = index === 0 ? "Arrival and rest" : index === days.length - 1 ? "Going home" : "Free day";

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        {shown.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => onChoose(template)}
            className="rounded-box border border-field/60 bg-white px-4 py-2.5 text-left hover:border-ink hover:bg-primary-soft"
          >
            <span className="block font-medium">{template.title}</span>
            <span className="block text-sm text-muted">{hintOf(days, index, template)}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 -ml-2 flex flex-wrap">
        <Button variant="quiet" className="px-3!" onClick={() => onWrite(quick)}>
          {quick}
        </Button>
        <Button variant="quiet" className="px-3!" onClick={() => onWrite("")}>
          Write it myself
        </Button>
        {shown.length < sorted.length && (
          <Button variant="quiet" className="px-3!" onClick={() => setShowsAll(true)}>
            See all {sorted.length} ready-made days
          </Button>
        )}
      </div>
    </div>
  );
}
