import { X } from "lucide-react";
import { Button } from "./button";

type Props = { hasTitle?: boolean; ages: number[]; onChange: (ages: number[]) => void };

export const ChildAges = ({ hasTitle = true, ages, onChange }: Props) => (
  <div>
    {hasTitle && <p className="mb-1.5 text-sm font-medium">Children and their ages</p>}
    <div className="flex flex-wrap items-center gap-2">
      {ages.map((age, i) => (
        <span key={i} className="inline-flex h-field items-center overflow-hidden rounded-box border border-field bg-white">
          <select
            aria-label={`Age of child ${i + 1}`}
            value={age}
            onChange={(event) => onChange(ages.map((old, n) => (n === i ? Number(event.target.value) : old)))}
            className="h-full bg-white pl-4 text-sm font-medium"
          >
            {Array.from({ length: 18 }, (_, n) => (
              <option key={n} value={n}>
                {n === 0 ? "Under 1" : n === 1 ? "1 year" : `${n} years`}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label={`Remove child ${i + 1}`}
            onClick={() => onChange(ages.filter((_, n) => n !== i))}
            className="grid size-11 place-items-center text-muted hover:text-danger"
          >
            <X className="size-4" />
          </button>
        </span>
      ))}
      <Button className="h-field" disabled={ages.length >= 50} onClick={() => onChange([...ages, 5])}>
        Add a child
      </Button>
    </div>
  </div>
);
