"use client";

import { CalendarDays, ChevronDown, MapPin, PlaneLanding, PlaneTakeoff, Plus, Users, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { ChildAges } from "@/components/child-ages";
import { TextArea, TextField } from "@/components/form";
import { Segments } from "@/components/list";
import { Sheet, sheetInput } from "@/components/sheet";
import { isEmptyDay } from "@/lib/day-plan";
import { formatDate } from "@/lib/format";
import {
  addStop,
  changeRefresh,
  changeStop,
  changeTravellers,
  isSameCity,
  removeStop,
  tripDates,
  type QuoteDraft,
} from "@/lib/quote-draft";
import type { SectionProps } from "./quote-builder";
import { Stepper } from "./stepper";

const input = `${sheetInput} h-field!`; // as high as the number boxes next to it
const TRAIN = "train"; // in the list of cities

// One line of facts, like in Notion: what it is on the left, the answer on the right
const Fact = ({ id, icon: Icon, label, children }: { id: string; icon: LucideIcon; label: string; children: React.ReactNode }) => (
  <div id={id} className="scroll-mt-28 gap-4 py-2 sm:flex">
    <p className="mb-1.5 flex shrink-0 items-center gap-2.5 text-muted sm:mb-0 sm:h-field sm:w-36">
      <Icon aria-hidden className="size-4.5" strokeWidth={1.75} /> {label}
    </p>
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">{children}</div>
  </div>
);

const firstChoices = [
  { value: "hotel", label: "Hotel" },
  { value: "freshen", label: "Freshen up" },
  { value: "places", label: "Sightseeing" },
] as const;

type WhereProps = { name: "arrival" | "departure"; label: string; places: string[] } & Pick<SectionProps, "draft" | "update">;

// Where and when they arrive, or leave
function Where({ name, label, places, draft, update }: WhereProps) {
  return (
    <>
      <input
        aria-label={`Where they ${label}`}
        name={name}
        list="arrival-places"
        maxLength={200}
        placeholder="Bhubaneswar airport"
        value={draft[name]}
        onChange={(event) => update((old) => ({ ...old, [name]: event.target.value }))}
        className={`${input} max-w-sm flex-1 basis-52`}
      />
      <input
        type="time"
        aria-label={`What time they ${label}`}
        name={`${name}Time`}
        value={draft[`${name}Time`]}
        onChange={(event) => update((old) => ({ ...old, [`${name}Time`]: event.target.value }))}
        className={input}
      />
      {name === "arrival" && (
        <datalist id="arrival-places">
          {places.map((place) => (
            <option key={place} value={place} />
          ))}
        </datalist>
      )}
    </>
  );
}

export function TripSection({ draft, update, data, customer }: SectionProps & { customer: string }) {
  const { label, endDate } = tripDates(draft);
  const [showsMore] = useState(Boolean(draft.message));
  const { refresh, hotelFirst, arrivalTime } = draft;

  // A shorter trip has fewer days. If one of those had a plan, say so and let them take it back.
  function changeTrip(change: (draft: QuoteDraft) => QuoteDraft) {
    const { days } = change(draft);
    const lost = draft.days.findIndex((day) => !isEmptyDay(day) && !days.includes(day));
    update(change, lost >= 0 ? `The trip is shorter, so the plan of Day ${lost + 1} is gone` : undefined);
  }

  function chooseFirst(first: (typeof firstChoices)[number]["value"]) {
    const firstCity = draft.stops.find((stop) => stop.cityId)?.cityId ?? "";
    update((old) => ({
      ...changeRefresh(old, first === "freshen" ? { cityId: firstCity, rooms: 1 } : null),
      hotelFirst: first !== "places",
    }));
  }

  const cityOptions = data.cities.map((city) => (
    <option key={city.id} value={city.id}>
      {city.name}
    </option>
  ));
  const tripCities = data.cities.filter((city) => draft.stops.some((stop) => stop.cityId === city.id));
  const arrivalPlaces = [
    "Bhubaneswar airport",
    "Bhubaneswar railway station",
    "Puri railway station",
    ...tripCities.map((city) => `${city.name} railway station`),
  ];

  return (
    <Sheet>
      <p className="text-muted">Quote for {customer}</p>
      <h1 id="title" className="scroll-mt-28">
        {/* A textarea and not an input, so a long name goes on to a second line on a phone */}
        <textarea
          aria-label="Name of the trip"
          name="title"
          rows={1}
          maxLength={150}
          placeholder="Name of the trip"
          value={draft.title}
          onChange={(event) => update((old) => ({ ...old, title: event.target.value.replace(/\n/g, " ") }))}
          className="-mx-3 -mb-2 field-sizing-content w-[calc(100%+1.5rem)] resize-none rounded-box px-3 py-2 text-3xl leading-tight font-semibold tracking-tight placeholder:text-muted/80 hover:bg-band focus:bg-band focus:outline-none"
        />
      </h1>

      <div className="mt-3">
        <Fact id="start" icon={CalendarDays} label="Start date">
          <input
            type="date"
            name="startDate"
            aria-label="Start date"
            value={draft.startDate}
            onChange={(event) => update((old) => ({ ...old, startDate: event.target.value }))}
            className={input}
          />
          <span className="text-sm text-muted">
            {label}
            {endDate && `, home on ${formatDate(endDate)}`}
          </span>
        </Fact>

        <Fact id="people" icon={Users} label="Travellers">
          <Stepper
            label="Adults"
            unit="adult"
            value={draft.adults}
            min={1}
            onChange={(adults) => update((old) => changeTravellers(old, { adults, childrenAges: old.childrenAges }))}
          />
          <ChildAges
            hasTitle={false}
            ages={draft.childrenAges}
            onChange={(childrenAges) => update((old) => changeTravellers(old, { adults: old.adults, childrenAges }))}
          />
        </Fact>

        <Fact id="cities" icon={MapPin} label="They sleep in">
          {draft.stops.map((stop, i) => (
            <span key={i} id={`city-${i}`} className="flex w-full scroll-mt-28 flex-wrap items-center gap-2.5">
              <select
                aria-label={`City ${i + 1}`}
                name={`stop-${i}`}
                value={stop.cityId ?? TRAIN}
                onChange={(event) => {
                  const cityId = event.target.value === TRAIN ? null : event.target.value;
                  update((old) => changeStop(old, i, { cityId }));
                }}
                className={`${input} min-w-44`}
              >
                <option value="">Choose a city</option>
                {cityOptions}
                <option value={TRAIN}>Night on the train, no hotel</option>
              </select>
              <Stepper
                label={`Nights in city ${i + 1}`}
                unit="night"
                value={stop.nights}
                min={1}
                max={30}
                onChange={(nights) => changeTrip((old) => changeStop(old, i, { nights }))}
              />
              {draft.stops.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove city ${i + 1}`}
                  title="Remove"
                  onClick={() => changeTrip((old) => removeStop(old, i))}
                  className="grid size-11 place-items-center rounded-box text-muted hover:bg-danger-soft hover:text-danger"
                >
                  <X className="size-4.5" />
                </button>
              )}
              {isSameCity(draft.stops, i) && <span className="text-sm text-muted">another hotel</span>}
            </span>
          ))}
          <Button variant="quiet" className="-ml-2 px-3!" disabled={draft.stops.length >= 10} onClick={() => update(addStop)}>
            <Plus aria-hidden className="size-4" /> Add another city
          </Button>
        </Fact>

        <Fact id="arrive" icon={PlaneLanding} label="They arrive">
          <Where name="arrival" label="arrive" places={[...new Set(arrivalPlaces)]} draft={draft} update={update} />
          <div className="flex w-full flex-wrap items-center gap-2.5">
            <span aria-hidden className="text-sm text-muted">
              First
            </span>
            <Segments
              label="What they do first"
              value={refresh ? "freshen" : hotelFirst ? "hotel" : "places"}
              options={firstChoices}
              onChange={chooseFirst}
            />
            {refresh && (
              <>
                <select
                  aria-label="City where they freshen up"
                  name="refreshCity"
                  value={refresh.cityId}
                  onChange={(event) => update((old) => changeRefresh(old, { cityId: event.target.value, rooms: old.refresh?.rooms ?? 1 }))}
                  className={input}
                >
                  <option value="">Choose a city</option>
                  {cityOptions}
                </select>
                <Stepper
                  label="Rooms to freshen up"
                  unit="room"
                  value={refresh.rooms}
                  min={1}
                  max={50}
                  onChange={(rooms) => update((old) => changeRefresh(old, { cityId: old.refresh?.cityId ?? "", rooms }))}
                />
              </>
            )}
          </div>
          {refresh && <p className="w-full text-sm text-muted">A room for a few hours. It costs one extra night.</p>}
          {!refresh && hotelFirst && arrivalTime !== "" && arrivalTime < "11:00" && (
            <p className="w-full text-sm text-muted">Most hotels give the room at 12:00. For an early arrival, choose Freshen up.</p>
          )}
        </Fact>

        <Fact id="leave" icon={PlaneTakeoff} label="They leave">
          <Where name="departure" label="leave" places={[]} draft={draft} update={update} />
        </Fact>
      </div>

      {/* Closed at first. Most quotes do not need any of this. */}
      <details id="more" open={showsMore} className="group mt-4 scroll-mt-28 rounded-box bg-band">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
          <span>
            More details <span className="text-muted">(message, how long the price is good)</span>
          </span>
          <ChevronDown aria-hidden className="size-5 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="m-1.5 mt-0 space-y-4 rounded-box bg-white p-4">
          <TextArea
            label="Message to the customer"
            name="message"
            hint="You can leave this empty. We add a friendly greeting."
            value={draft.message}
            onChange={(event) => update((old) => ({ ...old, message: event.target.value }))}
          />
          <div className="max-w-xs">
            <TextField
              label="The price is good until"
              name="validUntil"
              type="date"
              value={draft.validUntil}
              onChange={(event) => update((old) => ({ ...old, validUntil: event.target.value }))}
            />
          </div>
        </div>
      </details>
    </Sheet>
  );
}
