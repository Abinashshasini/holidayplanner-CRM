"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/button";
import { sheetInput } from "@/components/sheet";

export type StepMenuProps = {
  time: string;
  otherDays: { index: number; label: string }[]; // empty for a step that belongs to its day, such as breakfast
  restGoesTo?: string; // "Day 2". Left out on the last day.
  isOnlyPlace: boolean;
  isFirst: boolean;
  isLast: boolean;
  onTime: (time: string) => void;
  onMoveTo: (day: number) => void;
  onShift: (by: -1 | 1) => void;
  onKeepOnly?: () => void; // only for a place
};

const row = "flex min-h-11 w-full items-center rounded-box px-3 text-left hover:bg-band";

// Keeps an open menu on the screen: not past the right edge, and not behind the bar at the bottom
export function fitOnScreen(menu: HTMLDivElement | null) {
  if (!menu) return;
  const tooFar = menu.getBoundingClientRect().right + 12 - document.documentElement.clientWidth;
  if (tooFar > 0) menu.style.left = `-${tooFar}px`;
  menu.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Everything you can do with one step of the day. It can do all that dragging can.
export function StepMenu({ onClose, ...props }: StepMenuProps & { onClose: () => void }) {
  const { time, otherDays, restGoesTo, isOnlyPlace, isFirst, isLast } = props;

  function run(action: () => void) {
    onClose();
    action();
  }

  return (
    <div
      ref={fitOnScreen}
      className="absolute top-full left-0 z-20 mt-1.5 w-72 scroll-mt-28 scroll-mb-28 rounded-box bg-white p-1.5 shadow-menu"
    >
      <label className="flex items-center justify-between gap-3 px-3 py-1.5">
        <span>Time</span>
        <input
          type="time"
          value={time}
          onChange={(event) => props.onTime(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && onClose()}
          className={sheetInput}
        />
      </label>
      {!(isFirst && isLast) && (
        <div className="flex gap-1.5 p-1.5">
          <Button className="flex-1 px-2!" disabled={isFirst} onClick={() => props.onShift(-1)}>
            <ArrowUp aria-hidden className="size-4" /> Earlier
          </Button>
          <Button className="flex-1 px-2!" disabled={isLast} onClick={() => props.onShift(1)}>
            <ArrowDown aria-hidden className="size-4" /> Later
          </Button>
        </div>
      )}
      {otherDays.length > 0 && (
        <>
          <p className="border-t border-line px-3 pt-3 pb-1 text-sm text-muted">Move to</p>
          {otherDays.map((day) => (
            <button key={day.index} type="button" className={row} onClick={() => run(() => props.onMoveTo(day.index))}>
              {day.label}
            </button>
          ))}
        </>
      )}
      {props.onKeepOnly && !isOnlyPlace && (
        <div className="mt-1.5 border-t border-line pt-1.5">
          <button type="button" className={row} onClick={() => run(props.onKeepOnly!)}>
            {restGoesTo ? `Keep only this. The rest goes to ${restGoesTo}` : "Keep only this. Remove the rest"}
          </button>
        </div>
      )}
    </div>
  );
}
