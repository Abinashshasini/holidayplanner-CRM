"use client";

import { Bus, Car, Clock, Coffee, DoorOpen, KeyRound, MapPin, MoonStar, ShowerHead, X, type LucideIcon } from "lucide-react";
import { formatTime } from "@/lib/format";
import type { StepDraft } from "@/lib/day-plan";
import type { StepKind } from "@/lib/types";
import { useMenu } from "@/lib/use-menu";
import type { DragProps } from "./place-chip";
import { StepMenu, type StepMenuProps } from "./step-menu";

const stepIcons: Record<Exclude<StepKind, "note">, LucideIcon> = {
  pickup: Car,
  breakfast: Coffee,
  freshen: ShowerHead,
  checkout: DoorOpen,
  place: MapPin,
  checkin: KeyRound,
  drop: Bus,
  night: MoonStar,
};

type Props = { step: StepDraft; hasFocus: boolean; onText: (text: string) => void } & StepMenuProps & DragProps;

// One step that is not a place: the pickup, a meal, the hotel. You can write your own words.
export function StepRow({ step, hasFocus, onText, onRemove, onDragStart, onDragEnd, ...menu }: Props) {
  const { ref, isOpen, setIsOpen } = useMenu();
  const Icon = step.kind === "note" ? undefined : stepIcons[step.kind];
  const name = step.text || "this step";

  return (
    <div ref={ref} className="group/step relative flex items-start gap-1">
      <button
        type="button"
        draggable
        title="Move it, or set a time"
        aria-label={`Move or set a time: ${name}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", name);
          event.dataTransfer.effectAllowed = "move";
          const box = event.currentTarget.parentElement;
          if (box) event.dataTransfer.setDragImage(box, 18, 18); // the whole row moves, not only the icon
          setIsOpen(false);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        className={`grid size-10 shrink-0 cursor-grab place-items-center rounded-box hover:bg-band active:cursor-grabbing ${isOpen ? "bg-band" : ""}`}
      >
        {Icon ? (
          <Icon aria-hidden className="size-4.5 text-primary" strokeWidth={1.75} />
        ) : (
          <span aria-hidden className="size-2 rounded-full bg-field" />
        )}
      </button>
      {menu.time && (
        <button
          type="button"
          aria-label={`Change the time of: ${name}`}
          onClick={() => setIsOpen(!isOpen)}
          className="h-10 shrink-0 pr-1 font-semibold"
        >
          {formatTime(menu.time)}
        </button>
      )}
      <textarea
        aria-label="What happens"
        rows={1}
        maxLength={300}
        autoFocus={hasFocus}
        placeholder="What happens? The customer reads this."
        value={step.text}
        onChange={(event) => onText(event.target.value.replace(/\n/g, " "))}
        className="field-sizing-content min-h-10 min-w-0 flex-1 resize-none rounded-box px-2 py-2 leading-6 placeholder:text-muted/80 hover:bg-band focus:bg-band focus:outline-none"
      />
      {!menu.time && (
        <button
          type="button"
          title="Set a time"
          aria-label={`Set a time: ${name}`}
          onClick={() => setIsOpen(!isOpen)}
          className="grid size-10 shrink-0 place-items-center rounded-box text-muted hover:bg-band hover:text-ink pointer-fine:opacity-0 pointer-fine:group-focus-within/step:opacity-100 pointer-fine:group-hover/step:opacity-100"
        >
          <Clock className="size-4" />
        </button>
      )}
      <button
        type="button"
        title="Remove"
        aria-label={`Remove: ${name}`}
        onClick={onRemove}
        className="grid size-10 shrink-0 place-items-center rounded-box text-muted hover:bg-danger-soft hover:text-danger pointer-fine:opacity-0 pointer-fine:group-focus-within/step:opacity-100 pointer-fine:group-hover/step:opacity-100"
      >
        <X className="size-4" />
      </button>
      {isOpen && <StepMenu {...menu} onClose={() => setIsOpen(false)} />}
    </div>
  );
}
