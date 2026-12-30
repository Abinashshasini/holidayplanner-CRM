"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { DayTemplate } from "@/lib/types";

export type DayPlace = DayTemplate["places"][number];
export type Day = { title: string; description: string; places: DayPlace[] };
export type SaveState = "empty" | "saved" | "saving" | "no-name" | "failed";

const WAIT = 700; // milliseconds without typing before we save

export const toBody = (day: Day) => ({
  title: day.title.trim(),
  description: day.description.trim() || null,
  placeIds: day.places.map((place) => place.id),
});

// Holds one day and saves it by itself, so nobody can forget to press Save.
export function useDay(saved?: DayTemplate) {
  const start: Day = { title: saved?.title ?? "", description: saved?.description ?? "", places: saved?.places ?? [] };
  const [day, setDay] = useState(start);
  const [state, setState] = useState<SaveState>(saved ? "saved" : "empty");
  const [error, setError] = useState<string>();
  const [id, setId] = useState(saved?.id);

  // The save runs later than the typing, so it reads the newest values from here
  const latest = useRef(start);
  const stored = useRef(start); // what the API has
  const storedId = useRef(saved?.id);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef(Promise.resolve());

  async function save() {
    const next = latest.current;
    if (next === stored.current) return;
    if (!next.title.trim()) return setState("no-name");
    setState("saving");
    try {
      if (storedId.current) {
        await api(`/day-templates/${storedId.current}`, { method: "PATCH", body: toBody(next) });
      } else {
        const created = await api<DayTemplate>("/day-templates", { method: "POST", body: toBody(next) });
        storedId.current = created.id;
        setId(created.id);
        // The address gets the real id, so a refresh opens this day again. The page does not reload.
        if (window.location.pathname === "/day-templates/new") window.history.replaceState(null, "", `/day-templates/${created.id}`);
      }
      stored.current = next;
      setError(undefined);
      if (latest.current === next) setState("saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("failed");
    }
  }

  // One save at a time. Two at once could make the same day twice.
  function saveNow() {
    clearTimeout(timer.current);
    queue.current = queue.current.then(save);
    return queue.current;
  }

  function change(part: Partial<Day>) {
    latest.current = { ...latest.current, ...part };
    setDay(latest.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, WAIT);
  }

  // After a delete, a waiting save must not bring the day back
  async function stop() {
    clearTimeout(timer.current);
    await queue.current;
    stored.current = latest.current;
  }

  const leave = useRef(saveNow);
  useEffect(() => {
    leave.current = saveNow;
  });
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current === stored.current) return;
      leave.current();
      event.preventDefault(); // the browser asks before it closes the tab
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      leave.current(); // another page was opened: save what is still waiting
    };
  }, []);

  return { day, id, state, error, change, saveNow, stop };
}
