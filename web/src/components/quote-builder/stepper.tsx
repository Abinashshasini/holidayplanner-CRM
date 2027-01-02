"use client";

import { useId } from "react";

type Props = { label: string; value: number; min?: number; max?: number; hint?: string; unit?: string; onChange: (value: number) => void };

const button = "grid h-full w-11 place-items-center text-lg font-medium hover:bg-band disabled:text-muted disabled:opacity-40";

// A number with minus and plus buttons, which is quicker than typing on a phone.
// With a "unit" the name is not shown above, but as a word behind the number: "2 nights".
export function Stepper({ label, value, min = 0, max = 99, hint, unit, onChange }: Props) {
  const id = useId();
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <div>
      <label htmlFor={id} className={unit ? "sr-only" : "mb-1.5 block text-sm font-medium"}>
        {label}
      </label>
      <div className="inline-flex h-field overflow-hidden rounded-box border border-field bg-white">
        <button type="button" className={button} aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>
          −
        </button>
        <input
          id={id}
          inputMode="numeric"
          value={value}
          onChange={(event) => set(Number(event.target.value.replace(/\D/g, "")) || min)}
          className={`text-center text-sm font-medium tabular-nums ${unit ? "w-7" : "w-12"}`}
        />
        {unit && (
          <span aria-hidden className="self-center pr-2 text-sm">
            {value === 1 ? unit : `${unit}s`}
          </span>
        )}
        <button type="button" className={button} aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
          +
        </button>
      </div>
      {hint && <p className="mt-1 max-w-60 text-xs text-muted">{hint}</p>}
    </div>
  );
}
