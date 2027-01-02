import { addDays, formatDate, joinStops, plural } from "@/lib/format";

type Stop = { cityId: string | null; city: string; nights: number };

const shortDate = (date: string) => formatDate(date).replace(/ \d{4}$/, "");

// The trip as a line: each part is as wide as its number of nights
export function RouteStrip({ stops: saved, startDate }: { stops: Stop[]; startDate: string }) {
  const stops = joinStops(saved);
  // Each stop starts after the nights of all the stops before it
  const startOf = (index: number) => stops.slice(0, index).reduce((sum, stop) => sum + stop.nights, 0);
  const nights = startOf(stops.length);

  return (
    <ol className="flex" aria-label="Route">
      {stops.map((stop, index) => (
        <li key={index} className="min-w-0 pr-3" style={{ flexGrow: stop.nights, flexBasis: 0 }}>
          <span aria-hidden className="mb-3 flex items-center">
            <span className={`size-2.5 shrink-0 rounded-full ${index === 0 ? "bg-primary" : "bg-ink"}`} />
            <span className="-mr-3 h-px flex-1 bg-ink/35" />
          </span>
          <span className="block truncate text-sm font-medium">{stop.city || "Choose a city"}</span>
          <span className="block text-xs text-ink/70">
            {plural(stop.nights, "night")}
            {startDate && `, ${shortDate(addDays(startDate, startOf(index)))}`}
          </span>
        </li>
      ))}
      <li className="shrink-0">
        <span aria-hidden className="mb-3 flex h-2.5 items-center">
          <span className="size-2.5 rounded-full border-[1.5px] border-ink" />
        </span>
        <span className="block text-sm font-medium">Home</span>
        {startDate && <span className="block text-xs text-ink/70">{shortDate(addDays(startDate, nights))}</span>}
      </li>
    </ol>
  );
}
