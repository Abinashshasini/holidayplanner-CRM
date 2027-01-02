"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/button";
import type { StepDraft } from "@/lib/day-plan";
import { useMenu } from "@/lib/use-menu";
import { fitOnScreen } from "./step-menu";

// What the office writes in almost every plan
const ideas = ["Lunch on the way", "Free time at the beach", "Boat ride", "Time for shopping", "Evening free"];

type Props = {
  dayName: string; // "day 2"
  missing: StepDraft[]; // usual steps that are not in the day, such as the check-in
  hasNote: boolean;
  onAdd: (step: StepDraft) => void; // without a text, the person writes it
  onNote: () => void;
};

const row = "flex min-h-11 w-full items-center rounded-box px-3 text-left hover:bg-band";

// Everything in a day that is not a place
export function AddStep({ dayName, missing, hasNote, onAdd, onNote }: Props) {
  const { ref, isOpen, setIsOpen } = useMenu();
  const note = (text: string): StepDraft => ({ kind: "note", time: "", text });

  function run(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div ref={ref} className="relative mt-2">
      <Button aria-haspopup="true" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <Plus aria-hidden className="size-4" /> Add a step <span className="sr-only">to {dayName}</span>
      </Button>
      {isOpen && (
        <div
          ref={fitOnScreen}
          className="absolute top-full left-0 z-20 mt-1.5 w-80 scroll-mt-28 scroll-mb-28 rounded-box bg-white p-1.5 shadow-menu"
        >
          <button type="button" className={`${row} font-medium`} onClick={() => run(() => onAdd(note("")))}>
            Write it myself
          </button>
          {[...missing, ...ideas.map(note)].map((step) => (
            <button key={step.text} type="button" className={`${row} py-2 leading-snug`} onClick={() => run(() => onAdd(step))}>
              {step.text}
            </button>
          ))}
          {!hasNote && (
            <div className="mt-1.5 border-t border-line pt-1.5">
              <button type="button" className={row} onClick={() => run(onNote)}>
                A text about the whole day
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
