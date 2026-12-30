"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/components/button";
import { DataView } from "@/components/list";
import { Finder, Sheet, SheetHeader } from "@/components/sheet";
import { Tag } from "@/components/tag";
import { useUser } from "@/components/user-context";
import { matches } from "@/lib/find";
import type { DayTemplate } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const citiesOf = (day: DayTemplate) => [...new Set(day.places.map((place) => place.city))];

// Every row has the same height, because long text is cut to one line. So a long day never pushes the others out of place.
const DayRow = ({ day }: { day: DayTemplate }) => (
  <li>
    <Link href={`/day-templates/${day.id}`} className="flex items-center gap-4 rounded-box px-3 py-3.5 hover:bg-band">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{day.title}</span>
        <span className="block truncate text-sm text-muted">{day.places.map((place) => place.name).join(", ") || "No places"}</span>
      </span>
      <span className="hidden shrink-0 gap-1.5 sm:flex">
        {citiesOf(day)
          .slice(0, 2)
          .map((city) => (
            <Tag key={city}>{city}</Tag>
          ))}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
    </Link>
  </li>
);

export default function DayTemplatesPage() {
  const { isAdmin } = useUser();
  const days = useApi<DayTemplate[]>("/day-templates");
  const [search, setSearch] = useState("");

  return (
    <Sheet>
      <SheetHeader title="Ready-made days" description="Write a day once. Then choose it in any quote.">
        {isAdmin && (
          <ButtonLink href="/day-templates/new" variant="primary">
            <Plus aria-hidden className="size-4" /> New day
          </ButtonLink>
        )}
      </SheetHeader>

      <DataView state={days} isEmpty={(rows) => rows.length === 0} empty="No days yet. Press New day to write the first one.">
        {(rows) => {
          const found = rows.filter((day) =>
            matches([day.title, ...day.places.flatMap((place) => [place.name, place.city])].join(" "), search),
          );
          return (
            <>
              <Finder label="Find a day, a place or a city" value={search} onChange={setSearch} />
              <ul className="-mx-3 divide-y divide-line">
                {found.map((day) => (
                  <DayRow key={day.id} day={day} />
                ))}
              </ul>
              {found.length === 0 && <p className="py-8 text-center text-muted">Nothing found. Try another word.</p>}
            </>
          );
        }}
      </DataView>
    </Sheet>
  );
}
