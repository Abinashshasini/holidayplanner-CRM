"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import { statuses, type Dashboard, type Status } from "@/lib/types";

const weekday = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "narrow" });
const sum = (days: Dashboard["perDay"]) => days.reduce((total, day) => total + day.count, 0);

function compare(now: number, before: number) {
  if (now === before) return "the same as the two weeks before";
  return `${Math.abs(now - before)} ${now > before ? "more" : "fewer"} than the two weeks before`;
}

// One bar for each of the last 14 days
export function LeadChart({ perDay }: { perDay: Dashboard["perDay"] }) {
  const days = perDay.slice(-14);
  const now = sum(days);
  const [active, setActive] = useState(days.length - 1);
  const max = Math.max(3, ...days.map((day) => day.count));

  return (
    <div className="grid items-end gap-6 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <p>
        <span className="block text-4xl leading-none font-semibold">{now}</span>
        <span className="mt-3 block text-sm text-muted">enquiries in two weeks, {compare(now, sum(perDay.slice(-28, -14)))}</span>
      </p>
      <ol className="flex h-44" aria-label="Enquiries per day">
        {days.map((day, i) => {
          const isActive = i === active;
          return (
            // On a phone, only the last 7 days have room
            <li key={day.date} className={`min-w-0 flex-1 ${i < 7 ? "max-sm:hidden" : ""}`}>
              <button
                type="button"
                aria-label={`${formatDate(day.date)}: ${day.count === 1 ? "1 enquiry" : `${day.count} enquiries`}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className={`flex h-full w-full flex-col items-center justify-end rounded-box pb-1 ${isActive ? "bg-band" : ""}`}
              >
                <span className="flex w-3/5 flex-1 flex-col items-center justify-end">
                  {isActive && <span className="mb-1 text-sm font-medium">{day.count}</span>}
                  <span
                    className={`w-full rounded-t-sm ${isActive ? "bg-primary" : day.count > 0 ? "bg-ink" : "bg-line"}`}
                    style={{ height: `${Math.max(1, (day.count / max) * 85)}%` }}
                  />
                </span>
                <span className={`mt-2 text-xs ${isActive ? "font-medium" : "text-muted"}`}>{weekday(day.date)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const barColors: Record<Status, string> = {
  new: "bg-primary",
  contacted: "bg-mist",
  quoted: "bg-ink",
  won: "bg-leaf",
  lost: "bg-field",
};

// A longer bar means more enquiries. The number says it exactly.
export function LeadProgress({ byStatus }: { byStatus: Dashboard["byStatus"] }) {
  const max = Math.max(1, ...byStatus.map((row) => row.count));
  return (
    <ul className="space-y-3.5">
      {byStatus.map(({ status, count }) => (
        <li key={status} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3">
          <span>{statuses[status]}</span>
          <span aria-hidden className="h-2 overflow-hidden rounded-full bg-band">
            <span className={`block h-full rounded-full ${barColors[status]}`} style={{ width: `${(count / max) * 100}%` }} />
          </span>
          <span className="text-right font-medium">{count}</span>
        </li>
      ))}
    </ul>
  );
}
