"use client";

import { ArrowLeft, ArrowRight, GripVertical, X } from "lucide-react";
import { Button } from "@/components/button";
import { useMenu } from "@/lib/use-menu";

type Props = {
  name: string;
  otherDays: { index: number; label: string }[];
  restGoesTo?: string; // "Day 2". Left out when this is the only place, or the last day.
  isAlone: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMoveTo: (day: number) => void;
  onShift: (by: -1 | 1) => void;
  onKeepOnly: () => void;
  onRemove: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
};

const row = "flex min-h-11 w-full items-center rounded-box px-3 text-left hover:bg-band disabled:text-muted disabled:opacity-50";

// Keeps an open menu on the screen: not past the right edge, and not behind the bar at the bottom
function fitOnScreen(menu: HTMLDivElement | null) {
  if (!menu) return;
  const tooFar = menu.getBoundingClientRect().right + 12 - document.documentElement.clientWidth;
  if (tooFar > 0) menu.style.left = `-${tooFar}px`;
  menu.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// One place in a day. Drag it with a mouse, or press it: the menu can do everything that dragging can.
export function PlaceChip(props: Props) {
  const { name, otherDays, restGoesTo, isAlone, isFirst, isLast } = props;
  const { ref, isOpen, setIsOpen } = useMenu();

  function run(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div ref={ref} className="relative">
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", name);
          event.dataTransfer.effectAllowed = "move";
          setIsOpen(false);
          props.onDragStart();
        }}
        onDragEnd={props.onDragEnd}
        className={`flex h-10 cursor-grab items-center rounded-box border bg-white text-sm active:cursor-grabbing ${isOpen ? "border-primary" : "border-field/60 hover:border-ink"}`}
      >
        <button
          type="button"
          aria-haspopup="true"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="flex h-full cursor-[inherit] items-center gap-1 rounded-l-box pr-1 pl-1.5"
        >
          <GripVertical aria-hidden className="size-4 shrink-0 text-field" />
          {name}
        </button>
        <button
          type="button"
          title="Remove"
          aria-label={`Remove ${name}`}
          onClick={props.onRemove}
          className="grid h-full w-9 place-items-center rounded-r-box text-muted hover:bg-danger-soft hover:text-danger"
        >
          <X className="size-4" />
        </button>
      </div>

      {isOpen && (
        <div
          ref={fitOnScreen}
          className="absolute top-full left-0 z-20 mt-1.5 w-72 scroll-mt-28 scroll-mb-28 rounded-box bg-white p-1.5 shadow-menu"
        >
          <p className="px-3 pt-2 pb-1 text-sm text-muted">Move to</p>
          {otherDays.map((day) => (
            <button key={day.index} type="button" className={row} onClick={() => run(() => props.onMoveTo(day.index))}>
              {day.label}
            </button>
          ))}
          {!isAlone && (
            <>
              <div className="my-1.5 border-t border-line" />
              <button type="button" className={row} onClick={() => run(props.onKeepOnly)}>
                {restGoesTo ? `Keep only this. The rest goes to ${restGoesTo}` : "Keep only this. Remove the rest"}
              </button>
              <div className="flex gap-1.5 p-1.5">
                <Button className="flex-1 px-2!" disabled={isFirst} onClick={() => props.onShift(-1)}>
                  <ArrowLeft aria-hidden className="size-4" /> Earlier
                </Button>
                <Button className="flex-1 px-2!" disabled={isLast} onClick={() => props.onShift(1)}>
                  Later <ArrowRight aria-hidden className="size-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
