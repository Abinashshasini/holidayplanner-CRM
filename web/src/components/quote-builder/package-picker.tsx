"use client";

import { Route } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Panel } from "@/components/panel";
import { plural } from "@/lib/format";
import { packageSummary } from "@/lib/packages";
import { applyPackage, countNights } from "@/lib/quote-draft";
import type { SectionProps } from "./quote-builder";

const MOST = 4;

// The fastest way to begin: a whole trip that the office sold before. Gone as soon as one day has a plan.
export function PackagePicker({ draft, update, data }: SectionProps) {
  const [showsAll, setShowsAll] = useState(false);
  const nights = countNights(draft.stops);
  const cityIds = draft.stops.map((stop) => stop.cityId).filter(Boolean);

  // The same number of nights first, and then the same cities
  const distance = (stops: { cityId: string | null; nights: number }[]) =>
    Math.abs(countNights(stops) - nights) - cityIds.filter((id) => stops.some((stop) => stop.cityId === id)).length / 10;
  const sorted = [...data.packages].sort((a, b) => distance(a.plan.stops) - distance(b.plan.stops));
  const shown = showsAll ? sorted : sorted.slice(0, MOST);

  return (
    <Panel title="Start with a package" icon={Route} hint="It fills in the cities and all the days. You can change everything after.">
      <div className="grid gap-2 sm:grid-cols-2">
        {shown.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => update((old) => applyPackage(old, item.plan, data.cities), `${item.title} is filled in`)}
            className="rounded-box border border-field/60 bg-white px-4 py-2.5 text-left hover:border-ink hover:bg-primary-soft"
          >
            <span className="block font-medium">{item.title}</span>
            <span className="block text-sm text-muted">{packageSummary(item.plan)}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3">
        {shown.length < sorted.length && (
          <Button variant="quiet" className="-ml-2 px-3!" onClick={() => setShowsAll(true)}>
            See all {plural(sorted.length, "package")}
          </Button>
        )}
        <p className="py-2 text-sm text-muted">Nothing fits? Plan each day yourself below.</p>
      </div>
    </Panel>
  );
}
