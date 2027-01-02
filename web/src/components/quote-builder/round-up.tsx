import { TextField } from "@/components/form";
import { formatRupees } from "@/lib/format";
import { roundUpChoices } from "@/lib/quote-draft";

const chip = "min-h-11 rounded-box border px-4 font-medium tabular-nums transition-colors";

type Props = {
  name: string;
  calculated: number;
  value: number | null;
  onChange: (value: number | null) => void;
};

// Turns 46,137 into a clean price like 49,000. One tap, or their own number.
export function RoundUp({ name, calculated, value, onChange }: Props) {
  const choices = roundUpChoices(calculated);
  const isTooLow = value !== null && value < calculated;
  const isTooHigh = value !== null && value > calculated * 2;

  return (
    <div>
      <p id={`${name}-label`} className="mb-2 font-medium">
        Round up the price
      </p>
      <div role="group" aria-labelledby={`${name}-label`} className="mb-3 flex flex-wrap gap-2">
        {[null, ...choices].map((choice) => {
          const isChosen = value === choice;
          return (
            <button
              key={choice}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChange(choice)}
              className={`${chip} ${isChosen ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink hover:bg-band"}`}
            >
              {choice === null ? "No rounding" : formatRupees(choice)}
            </button>
          );
        })}
      </div>
      <TextField
        label="Or write your own price (₹)"
        name={name}
        inputMode="numeric"
        value={value ?? ""}
        placeholder={`More than ${calculated.toLocaleString("en-IN")}`}
        onChange={(event) => onChange(Math.min(Number(event.target.value.replace(/\D/g, "")), 99_999_999) || null)}
      />
      {(isTooLow || isTooHigh) && (
        <p role="status" className="mt-1 text-sm font-medium text-danger">
          {isTooLow
            ? `The price is ${formatRupees(calculated)}. Choose a higher number.`
            : "This is more than double the price. Check the zeros."}
        </p>
      )}
    </div>
  );
}
