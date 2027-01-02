"use client";

import { GripVertical, X } from "lucide-react";
import { formatTime } from "@/lib/format";
import { useMenu } from "@/lib/use-menu";
import { StepMenu, type StepMenuProps } from "./step-menu";

export type DragProps = { onRemove: () => void; onDragStart: () => void; onDragEnd: () => void };

// One place in a day. Drag it with a mouse, or press it: the menu can do everything that dragging can.
export function PlaceChip({ name, onRemove, onDragStart, onDragEnd, ...menu }: { name: string } & StepMenuProps & DragProps) {
  const { ref, isOpen, setIsOpen } = useMenu();

  return (
    <div ref={ref} className="relative">
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", name);
          event.dataTransfer.effectAllowed = "move";
          setIsOpen(false);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        className={`flex min-h-10 cursor-grab items-stretch rounded-box border bg-white text-sm active:cursor-grabbing ${isOpen ? "border-primary" : "border-field/60 hover:border-ink"}`}
      >
        <button
          type="button"
          aria-haspopup="true"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="flex cursor-[inherit] items-center gap-1 rounded-l-box py-1.5 pr-1 pl-1.5 text-left"
        >
          <GripVertical aria-hidden className="size-4 shrink-0 text-field" />
          {menu.time && <span className="shrink-0 font-semibold">{formatTime(menu.time)}</span>}
          {name}
        </button>
        <button
          type="button"
          title="Remove"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="grid w-9 place-items-center rounded-r-box text-muted hover:bg-danger-soft hover:text-danger"
        >
          <X className="size-4" />
        </button>
      </div>
      {isOpen && <StepMenu {...menu} onClose={() => setIsOpen(false)} />}
    </div>
  );
}
