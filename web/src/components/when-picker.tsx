"use client";

import { useState } from "react";
import { formatWhen, toLocalInput } from "@/lib/format";

function at(daysFromNow: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
}

// The times people really say on the phone
const choices: { label: string; when: () => Date }[] = [
  { label: "In 2 hours", when: () => new Date(Date.now() + 2 * 3_600_000) },
  { label: "Tomorrow morning", when: () => at(1, 11) },
  { label: "Tomorrow evening", when: () => at(1, 18) },
  { label: "In 3 days", when: () => at(3, 11) },
  { label: "Next week", when: () => at(7, 11) },
];

const chip = "h-11 rounded-full border px-4 text-sm font-medium transition-colors";

type Props = { value: string | null; onChange: (value: string | null) => void };

export function WhenPicker({ value, onChange }: Props) {
  const [chosen, setChosen] = useState<string>();
  const [isExact, setIsExact] = useState(false);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {choices.map(({ label, when }) => {
          const isOn = chosen === label && value !== null;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={isOn}
              onClick={() => {
                setChosen(label);
                setIsExact(false);
                onChange(when().toISOString());
              }}
              className={`${chip} ${isOn ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink"}`}
            >
              {label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={isExact}
          onClick={() => {
            setIsExact(true);
            setChosen(undefined);
          }}
          className={`${chip} ${isExact ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink"}`}
        >
          Another day
        </button>
      </div>
      {isExact && (
        <input
          type="datetime-local"
          aria-label="Day and time of the call"
          value={value ? toLocalInput(value) : ""}
          onChange={(event) => onChange(event.target.value ? new Date(event.target.value).toISOString() : null)}
          className="mt-3 rounded-box border border-field bg-white px-4 py-3"
        />
      )}
      {value && (
        <p className="mt-3 text-sm">
          Next call: <span className="font-medium">{formatWhen(value)}</span>{" "}
          <button type="button" onClick={() => onChange(null)} className="ml-2 underline underline-offset-4">
            Remove
          </button>
        </p>
      )}
    </div>
  );
}
