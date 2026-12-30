"use client";

import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Panel } from "@/components/panel";
import { PlaceBox } from "@/components/place-box";
import { addDays, formatDate } from "@/lib/format";
import {
  changeAt,
  choosePlan,
  cityIdOfDay,
  isEmptyDay,
  keepOnly,
  movePlace,
  planFor,
  removePlace,
  type DayDraft,
  type Spot,
} from "@/lib/quote-draft";
import type { DayTemplate } from "@/lib/types";
import { PlaceChip } from "./place-chip";
import { PlanPicker } from "./plan-picker";
import type { SectionProps } from "./quote-builder";

const shortDate = (date: string) => formatDate(date).replace(/ \d{4}$/, "");

const paper = "-mx-2.5 w-[calc(100%+1.25rem)] rounded-box px-2.5 placeholder:text-muted/80 hover:bg-band focus:bg-band focus:outline-none";

export function DaysSection({ draft, update, data }: SectionProps) {
  const { days, stops, startDate } = draft;
  const [writing, setWriting] = useState<number>(); // an empty day that someone writes by hand
  const [choosing, setChoosing] = useState<number>(); // a day that gets another plan
  const [noting, setNoting] = useState<number>(); // a day that gets a text
  const [dragged, setDragged] = useState<Spot>();
  const [over, setOver] = useState<Spot>(); // where the place will land

  const setDays = (change: (days: DayDraft[]) => DayDraft[], message?: string) =>
    update((old) => ({ ...old, days: change(old.days) }), message);
  const setDay = (index: number, change: Partial<DayDraft>) => setDays((old) => changeAt(old, index, change));

  const cityName = (index: number) => {
    const id = index < 0 ? null : cityIdOfDay(stops, index);
    return data.cities.find((city) => city.id === id)?.name;
  };

  function choose(index: number, template: DayTemplate) {
    const { places, shareWith } = planFor(days, index, template);
    const isReplacing = !isEmptyDay(days[index]);
    let message = isReplacing ? `Day ${index + 1} has a new plan` : undefined;
    if (shareWith !== undefined && places.length > 0) message = `The places are shared between Day ${shareWith + 1} and Day ${index + 1}`;
    setDays((old) => choosePlan(old, index, template), message);
    setChoosing(undefined);
  }

  function move(from: Spot, to: Spot) {
    const place = days[from.day].places[from.index];
    setDays((old) => movePlace(old, from, to), from.day === to.day ? undefined : `${place} is on Day ${to.day + 1} now`);
  }

  function drop() {
    if (dragged && over) move(dragged, over);
    setDragged(undefined);
    setOver(undefined);
  }

  return (
    <Panel title="Day plan" icon={CalendarDays} hint="Drag a place to another day, or press it to move it.">
      <ol className="-my-5 divide-y divide-line">
        {days.map((day, i) => {
          const city = cityName(i);
          const cities = [cityName(i - 1), city].filter((name) => name !== undefined);
          const isEmpty = isEmptyDay(day) && writing !== i;
          const isTarget = dragged !== undefined && over?.day === i;
          return (
            <li
              key={i}
              id={`day-${i}`}
              onDragOver={(event) => {
                if (!dragged) return;
                event.preventDefault(); // without this, the browser does not allow a drop
                setOver({ day: i, index: day.places.length });
              }}
              onDrop={(event) => {
                event.preventDefault();
                drop();
              }}
              className={`-mx-5 scroll-mt-28 gap-5 px-5 py-5 transition-colors sm:flex ${isTarget ? "bg-primary-soft" : ""}`}
            >
              <div className="mb-3 flex shrink-0 items-baseline gap-2.5 sm:mb-0 sm:w-28 sm:flex-col sm:gap-0.5 sm:pt-1.5">
                <h3 className="text-lg leading-tight font-semibold">Day {i + 1}</h3>
                {startDate && <span className="text-sm">{shortDate(addDays(startDate, i))}</span>}
                <span className="text-sm text-muted">{i === days.length - 1 ? "Going home" : (city ?? "City not chosen")}</span>
              </div>

              <div className="min-w-0 flex-1">
                {isEmpty ? (
                  <PlanPicker
                    days={days}
                    index={i}
                    cities={cities}
                    templates={data.templates}
                    onChoose={(template) => choose(i, template)}
                    onWrite={(title) => (title ? setDay(i, { title }) : setWriting(i))}
                  />
                ) : (
                  <>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <input
                          aria-label={`Name of day ${i + 1}`}
                          name={`day-${i}-title`}
                          maxLength={200}
                          placeholder="Name this day"
                          autoFocus={writing === i}
                          value={day.title}
                          onChange={(event) => setDay(i, { title: event.target.value })}
                          className={`${paper} h-10 text-lg font-medium`}
                        />
                      </div>
                      <Button variant="quiet" className="min-h-10! px-3!" onClick={() => setChoosing(choosing === i ? undefined : i)}>
                        {choosing === i ? "Cancel" : "Change plan"} <span className="sr-only">of day {i + 1}</span>
                      </Button>
                    </div>

                    {choosing === i && (
                      <div className="my-2 rounded-box bg-band p-3">
                        <PlanPicker
                          days={days}
                          index={i}
                          cities={cities}
                          templates={data.templates}
                          onChoose={(template) => choose(i, template)}
                          onWrite={(title) => {
                            setDays((old) => changeAt(old, i, { title, description: "", places: [] }), `Day ${i + 1} has a new plan`);
                            setChoosing(undefined);
                            setWriting(i);
                          }}
                        />
                      </div>
                    )}

                    {(day.description || noting === i) && (
                      <textarea
                        aria-label={`What happens on day ${i + 1}`}
                        name={`day-${i}-description`}
                        rows={2}
                        maxLength={2000}
                        autoFocus={noting === i}
                        placeholder="What happens on this day? The customer reads this."
                        value={day.description}
                        onChange={(event) => setDay(i, { description: event.target.value })}
                        className={`${paper} field-sizing-content resize-none py-1.5 text-muted`}
                      />
                    )}

                    {day.places.length > 0 && (
                      <ul className="mt-1.5 flex flex-wrap gap-2" aria-label={`Places on day ${i + 1}`}>
                        {day.places.map((place, n) => {
                          const isLast = n === day.places.length - 1;
                          const line = !isTarget ? "" : over.index === n ? "-left-[6px]" : isLast && over.index > n ? "-right-[6px]" : "";
                          return (
                            <li
                              key={place}
                              onDragOver={(event) => {
                                if (!dragged) return;
                                event.preventDefault();
                                event.stopPropagation(); // the day would say "at the end"
                                const box = event.currentTarget.getBoundingClientRect();
                                const isAfter = event.clientX > box.left + box.width / 2;
                                setOver({ day: i, index: n + (isAfter ? 1 : 0) });
                              }}
                              className={`relative ${dragged?.day === i && dragged.index === n ? "opacity-40" : ""}`}
                            >
                              {/* A line shows where the place will land */}
                              {line && <span aria-hidden className={`absolute inset-y-0 w-1 rounded-full bg-primary ${line}`} />}
                              <PlaceChip
                                name={place}
                                otherDays={days.flatMap((_, d) =>
                                  d === i
                                    ? []
                                    : [{ index: d, label: `Day ${d + 1}${days[d].title ? `, ${days[d].title}` : ", no plan yet"}` }],
                                )}
                                restGoesTo={i < days.length - 1 ? `Day ${i + 2}` : undefined}
                                isAlone={day.places.length === 1}
                                isFirst={n === 0}
                                isLast={isLast}
                                onMoveTo={(to) => move({ day: i, index: n }, { day: to, index: days[to].places.length })}
                                onShift={(by) => move({ day: i, index: n }, { day: i, index: by === 1 ? n + 2 : n - 1 })}
                                onKeepOnly={() =>
                                  setDays(
                                    (old) => keepOnly(old, { day: i, index: n }),
                                    i < days.length - 1 ? `The other places are on Day ${i + 2} now` : "The other places are removed",
                                  )
                                }
                                onRemove={() => setDays((old) => removePlace(old, { day: i, index: n }), `${place} is removed`)}
                                onDragStart={() => setDragged({ day: i, index: n })}
                                onDragEnd={() => {
                                  setDragged(undefined);
                                  setOver(undefined);
                                }}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center gap-x-2">
                      <div className="w-full max-w-sm">
                        <PlaceBox
                          label={`Add a place to day ${i + 1}`}
                          placeholder="Add a place"
                          places={data.places}
                          taken={day.places}
                          near={cities}
                          newHint="to this quote"
                          onPick={(place) => setDays((old) => changeAt(old, i, { places: [...old[i].places, place.name] }))}
                          onNew={(name) => setDays((old) => changeAt(old, i, { places: [...old[i].places, name] }))}
                        />
                      </div>
                      {!day.description && noting !== i && (
                        <Button variant="quiet" className="mt-2 px-3!" onClick={() => setNoting(i)}>
                          Add a note
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
