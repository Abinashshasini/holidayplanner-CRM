"use client";

import { CalendarDays, MapPin, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Panel } from "@/components/panel";
import { PlaceBox } from "@/components/place-box";
import {
  addStep,
  areTimesInOrder,
  changeAt,
  choosePlan,
  isEmptyDay,
  keepOnly,
  missingSteps,
  moveStep,
  placesOf,
  placeStep,
  planFor,
  removeStep,
  replacePlan,
  stopOfNight,
  type DayDraft,
  type Spot,
  type StepDraft,
} from "@/lib/day-plan";
import { addDays, formatDate } from "@/lib/format";
import type { QuoteDraft } from "@/lib/quote-draft";
import type { DayTemplate } from "@/lib/types";
import { AddStep } from "./add-step";
import { PlaceChip } from "./place-chip";
import { PlanPicker } from "./plan-picker";
import type { SectionProps } from "./quote-builder";
import { StepRow } from "./step-row";

const shortDate = (date: string) => formatDate(date).replace(/ \d{4}$/, "");

const paper = "-mx-2.5 w-[calc(100%+1.25rem)] rounded-box px-2.5 placeholder:text-muted/80 hover:bg-band focus:bg-band focus:outline-none";

type Numbered = { step: StepDraft; index: number };

// Places next to each other stand in one line. Every other step has a line of its own.
function toRuns(steps: StepDraft[]) {
  const runs: Numbered[][] = [];
  steps.forEach((step, index) => {
    const last = runs.at(-1);
    if (step.kind === "place" && last?.[0].step.kind === "place") last.push({ step, index });
    else runs.push([{ step, index }]);
  });
  return runs;
}

export function DaysSection({ draft, update, data }: SectionProps) {
  const { days, stops, startDate } = draft;
  const [writing, setWriting] = useState<number>(); // an empty day that someone writes by hand
  const [choosing, setChoosing] = useState<number>(); // a day that gets another plan
  const [noting, setNoting] = useState<number>(); // a day that gets a text
  const [isNewStep, setIsNewStep] = useState(false); // a step without a text was just added, so it gets the cursor
  const [dragged, setDragged] = useState<Spot>();
  const [over, setOver] = useState<{ day: number; index?: number }>(); // where it will land

  const setDays = (change: (trip: QuoteDraft) => DayDraft[], message?: string) => update((old) => ({ ...old, days: change(old) }), message);
  const setDay = (index: number, change: Partial<DayDraft>) => setDays((old) => changeAt(old.days, index, change));
  const setStep = ({ day, index }: Spot, change: Partial<StepDraft>) =>
    setDays((old) => changeAt(old.days, day, { steps: changeAt(old.days[day].steps, index, change) }));

  // Where they sleep after this day
  const nightOf = (index: number) => {
    const stop = stops[stopOfNight(stops, index)];
    if (stop?.cityId === null) return "Night train";
    return data.cities.find((city) => city.id === stop?.cityId)?.name;
  };

  function choose(index: number, template: DayTemplate) {
    const { places, shareWith } = planFor(days, index, template);
    const isReplacing = !isEmptyDay(days[index]);
    let message = isReplacing ? `Day ${index + 1} has a new plan` : undefined;
    if (shareWith !== undefined && places.length > 0) message = `The places are shared between Day ${shareWith + 1} and Day ${index + 1}`;
    setDays((old) => choosePlan(old, index, template), message);
    setChoosing(undefined);
  }

  function move(from: Spot, to: { day: number; index?: number }) {
    const { text } = days[from.day].steps[from.index];
    setDays((old) => moveStep(old, from, to), from.day === to.day ? undefined : `${text} is on Day ${to.day + 1} now`);
  }

  // The pickup, the hotel and the night belong to their day. Places and notes can go to any day.
  const canLeave = (spot: Spot) => ["place", "note"].includes(days[spot.day].steps[spot.index].kind);
  const canDrop = (day: number) => dragged !== undefined && (dragged.day === day || canLeave(dragged));

  function drop() {
    if (dragged && over) move(dragged, over);
    setDragged(undefined);
    setOver(undefined);
  }

  // What a place and any other step have in common: the menu, and dragging
  const controls = (spot: Spot) => {
    const { day, index } = spot;
    const { steps } = days[day];
    const { kind, text, time } = steps[index];
    const isPlace = kind === "place";
    return {
      time,
      otherDays: canLeave(spot)
        ? days.flatMap((other, d) => (d === day ? [] : [{ index: d, label: `Day ${d + 1}, ${other.title || "no plan yet"}` }]))
        : [],
      restGoesTo: day < days.length - 1 ? `Day ${day + 2}` : undefined,
      isOnlyPlace: placesOf(days[day]).length === 1,
      isFirst: index === 0,
      isLast: index === steps.length - 1,
      onTime: (value: string) => setStep(spot, { time: value }),
      onMoveTo: (to: number) => move(spot, { day: to }),
      onShift: (by: -1 | 1) => move(spot, { day, index: by === 1 ? index + 2 : index - 1 }),
      onKeepOnly: isPlace
        ? () =>
            setDays(
              (old) => keepOnly(old, spot),
              day < days.length - 1 ? `The other places are on Day ${day + 2} now` : "The other places are removed",
            )
        : undefined,
      onRemove: () => setDays((old) => removeStep(old.days, spot), `${text || "The step"} is removed`),
      onDragStart: () => setDragged(spot),
      onDragEnd: () => {
        setDragged(undefined);
        setOver(undefined);
      },
    };
  };

  // Something is dragged over this step: it lands before or after it
  const dropZone = ({ day, index }: Spot, isRow: boolean) => ({
    onDragOver: (event: React.DragEvent) => {
      if (!canDrop(day)) return;
      event.preventDefault();
      event.stopPropagation(); // the day would say "after the other places"
      const box = event.currentTarget.getBoundingClientRect();
      const isAfter = isRow ? event.clientY > box.top + box.height / 2 : event.clientX > box.left + box.width / 2;
      setOver({ day, index: index + (isAfter ? 1 : 0) });
    },
  });

  // A line shows where it will land
  const landingLine = ({ day, index }: Spot, isRow: boolean, isLastInRun: boolean) => {
    if (!dragged || over?.day !== day || over.index === undefined) return null;
    const isBefore = over.index === index;
    if (!isBefore && !(isLastInRun && over.index === index + 1)) return null;
    const side = isRow ? (isBefore ? "-top-0.5" : "-bottom-0.5") : isBefore ? "-left-[6px]" : "-right-[6px]";
    return <span aria-hidden className={`absolute z-1 rounded-full bg-primary ${isRow ? "inset-x-0 h-1" : "inset-y-0 w-1"} ${side}`} />;
  };

  return (
    <Panel title="Day plan" icon={CalendarDays} hint="Each step is printed in the quote. Drag to move it, or press it to set a time.">
      <ol className="-my-5 divide-y divide-line">
        {days.map((day, i) => {
          const city = nightOf(i);
          const cities = [nightOf(i - 1), city].filter((name) => name !== undefined);
          const isEmpty = isEmptyDay(day) && writing !== i;
          const isTarget = canDrop(i) && over?.day === i;
          return (
            <li
              key={i}
              id={`day-${i}`}
              onDragOver={(event) => {
                if (!canDrop(i)) return;
                event.preventDefault(); // without this, the browser does not allow a drop
                setOver({ day: i });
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
                    onWrite={(title) => {
                      if (title) return setDay(i, { title });
                      setWriting(i);
                      setDays((old) => changeAt(old.days, i, { steps: missingSteps(old, i, data.cities) }));
                    }}
                  />
                ) : (
                  <>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        {/* A textarea, so a long name goes on to a second line on a phone */}
                        <textarea
                          rows={1}
                          aria-label={`Name of day ${i + 1}`}
                          name={`day-${i}-title`}
                          maxLength={200}
                          placeholder="Name this day"
                          autoFocus={writing === i}
                          value={day.title}
                          onChange={(event) => setDay(i, { title: event.target.value.replace(/\n/g, " ") })}
                          className={`${paper} field-sizing-content min-h-10 resize-none py-1.5 text-lg leading-7 font-medium`}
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
                            setDays((old) => replacePlan(old, i, { title }), `Day ${i + 1} has a new plan`);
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

                    {day.steps.length > 0 && (
                      <ol className="mt-1.5 -ml-2.5 space-y-1" aria-label={`Steps of day ${i + 1}`}>
                        {toRuns(day.steps).map((run) => {
                          const { step, index } = run[0];
                          const isFaded = (n: number) => (dragged?.day === i && dragged.index === n ? "opacity-40" : "");
                          if (step.kind !== "place") {
                            const spot = { day: i, index };
                            return (
                              <li key={index} {...dropZone(spot, true)} className={`relative ${isFaded(index)}`}>
                                {landingLine(spot, true, true)}
                                <StepRow
                                  step={step}
                                  hasFocus={isNewStep && step.text === ""}
                                  onText={(text) => setStep(spot, { text })}
                                  {...controls(spot)}
                                />
                              </li>
                            );
                          }
                          return (
                            <li key={index} className="flex items-start gap-1 py-1">
                              <span className="grid size-10 shrink-0 place-items-center">
                                <MapPin aria-hidden className="size-4.5 text-primary" strokeWidth={1.75} />
                              </span>
                              <ul className="flex min-w-0 flex-1 flex-wrap gap-2" aria-label="Places">
                                {run.map(({ step: place, index: n }, r) => (
                                  <li key={place.text} {...dropZone({ day: i, index: n }, false)} className={`relative ${isFaded(n)}`}>
                                    {landingLine({ day: i, index: n }, false, r === run.length - 1)}
                                    <PlaceChip name={place.text} {...controls({ day: i, index: n })} />
                                  </li>
                                ))}
                              </ul>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                    {!areTimesInOrder(day.steps) && (
                      <p className="mt-1 flex items-center gap-2 text-sm font-medium text-danger">
                        <TriangleAlert aria-hidden className="size-4 shrink-0" /> The times are not in order. Look at them again.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-2.5">
                      <div className="w-full max-w-sm">
                        <PlaceBox
                          label={`Add a place to day ${i + 1}`}
                          placeholder="Add a place"
                          places={data.places}
                          taken={placesOf(day)}
                          near={cities}
                          newHint="to this quote"
                          onPick={(place) => setDays((old) => addStep(old, i, placeStep(place.name)))}
                          onNew={(name) => setDays((old) => addStep(old, i, placeStep(name)))}
                        />
                      </div>
                      <AddStep
                        dayName={`day ${i + 1}`}
                        missing={missingSteps(draft, i, data.cities)}
                        hasNote={Boolean(day.description) || noting === i}
                        onAdd={(step) => {
                          setIsNewStep(step.text === "");
                          setDays((old) => addStep(old, i, step));
                        }}
                        onNote={() => setNoting(i)}
                      />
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
