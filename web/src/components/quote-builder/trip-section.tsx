"use client";

import { BedDouble, CalendarDays, ChevronDown, MapPin, Plus, Users, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { ChildAges } from "@/components/child-ages";
import { FieldRow, TextArea, TextField } from "@/components/form";
import { Sheet, sheetInput } from "@/components/sheet";
import { formatDate } from "@/lib/format";
import { addStop, changeRefresh, changeStop, isEmptyDay, removeStop, suggestRooms, tripDates, type QuoteDraft } from "@/lib/quote-draft";
import type { SectionProps } from "./quote-builder";
import { Stepper } from "./stepper";

// One line of facts, like in Notion: what it is on the left, the answer on the right
const Fact = ({ id, icon: Icon, label, children }: { id: string; icon: LucideIcon; label: string; children: React.ReactNode }) => (
  <div id={id} className="scroll-mt-28 gap-4 py-2 sm:flex">
    <p className="mb-1.5 flex shrink-0 items-center gap-2.5 text-muted sm:mb-0 sm:h-11 sm:w-36">
      <Icon aria-hidden className="size-4.5" strokeWidth={1.75} /> {label}
    </p>
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">{children}</div>
  </div>
);

export function TripSection({ draft, update, data, customer }: SectionProps & { customer: string }) {
  const { label, endDate } = tripDates(draft);
  const [showsMore] = useState(Boolean(draft.arrival || draft.departure || draft.refresh || draft.message));

  // A shorter trip has fewer days. If one of those had a plan, say so and let them take it back.
  function changeTrip(change: (draft: QuoteDraft) => QuoteDraft) {
    const lost = draft.days.slice(change(draft).days.length).some((day) => !isEmptyDay(day));
    update(change, lost ? "The trip is shorter, so the last day plan is gone" : undefined);
  }

  // New travellers change how many rooms and beds are needed
  const setTravellers = (adults: number, childrenAges: number[]) =>
    update((old) => ({ ...old, adults, childrenAges, ...suggestRooms(adults, childrenAges) }));

  const cityOptions = data.cities.map((city) => (
    <option key={city.id} value={city.id}>
      {city.name}
    </option>
  ));

  return (
    <Sheet>
      <p className="text-muted">Quote for {customer}</p>
      <h1 id="title" className="scroll-mt-28">
        <input
          aria-label="Name of the trip"
          name="title"
          maxLength={150}
          placeholder="Name of the trip"
          value={draft.title}
          onChange={(event) => update((old) => ({ ...old, title: event.target.value }))}
          className="-mx-3 w-[calc(100%+1.5rem)] rounded-box px-3 py-2 text-3xl leading-tight font-semibold tracking-tight placeholder:text-muted/80 hover:bg-band focus:bg-band focus:outline-none"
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
            className={sheetInput}
          />
          <span className="text-sm text-muted">
            {label}
            {endDate && `, home on ${formatDate(endDate)}`}
          </span>
        </Fact>

        <Fact id="cities" icon={MapPin} label="They sleep in">
          {draft.stops.map((stop, i) => (
            <span key={i} id={`city-${i}`} className="flex w-full scroll-mt-28 flex-wrap items-center gap-2.5">
              <select
                aria-label={`City ${i + 1}`}
                name={`stop-${i}`}
                value={stop.cityId}
                onChange={(event) => update((old) => changeStop(old, i, { cityId: event.target.value }))}
                className={`${sheetInput} min-w-44`}
              >
                <option value="">Choose a city</option>
                {cityOptions}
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
            </span>
          ))}
          <Button variant="quiet" className="-ml-2 px-3!" disabled={draft.stops.length >= 10} onClick={() => update(addStop)}>
            <Plus aria-hidden className="size-4" /> Add another city
          </Button>
        </Fact>

        <Fact id="people" icon={Users} label="Travellers">
          <Stepper
            label="Adults"
            unit="adult"
            value={draft.adults}
            min={1}
            onChange={(adults) => setTravellers(adults, draft.childrenAges)}
          />
          <ChildAges hasTitle={false} ages={draft.childrenAges} onChange={(ages) => setTravellers(draft.adults, ages)} />
        </Fact>

        <Fact id="rooms" icon={BedDouble} label="Rooms">
          <Stepper
            label="Rooms"
            unit="room"
            value={draft.rooms}
            min={1}
            max={50}
            onChange={(rooms) => update((old) => ({ ...old, rooms }))}
          />
          <Stepper
            label="Extra beds"
            unit="extra bed"
            value={draft.extraBeds}
            max={draft.rooms * 2}
            onChange={(extraBeds) => update((old) => ({ ...old, extraBeds }))}
          />
          <span className="text-sm text-muted">Children under 12 share a bed</span>
        </Fact>
      </div>

      {/* Closed at first. Most quotes do not need any of this. */}
      <details id="more" open={showsMore} className="group mt-4 scroll-mt-28 rounded-box bg-band">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
          <span>
            More details <span className="text-muted">(arrival, departure, message)</span>
          </span>
          <ChevronDown aria-hidden className="size-5 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="m-1.5 mt-0 space-y-4 rounded-box bg-white p-4">
          <FieldRow>
            <TextField
              label="Arrival"
              name="arrival"
              placeholder="2:00 am, Bhubaneswar airport"
              value={draft.arrival}
              onChange={(event) => update((old) => ({ ...old, arrival: event.target.value }))}
            />
            <TextField
              label="Departure"
              name="departure"
              placeholder="9:00 pm, Bhubaneswar airport"
              value={draft.departure}
              onChange={(event) => update((old) => ({ ...old, departure: event.target.value }))}
            />
          </FieldRow>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={draft.refresh !== null}
                onChange={(event) => {
                  const refresh = event.target.checked ? { cityId: draft.stops[0].cityId, rooms: draft.rooms } : null;
                  update((old) => changeRefresh(old, refresh));
                }}
              />
              <span>
                Refreshment room <span className="text-sm text-muted">for an early arrival, costs one extra night</span>
              </span>
            </label>
            {draft.refresh && (
              <>
                <select
                  aria-label="City of the refreshment room"
                  name="refreshCity"
                  value={draft.refresh.cityId}
                  onChange={(event) => update((old) => changeRefresh(old, { cityId: event.target.value, rooms: old.refresh?.rooms ?? 1 }))}
                  className={sheetInput}
                >
                  <option value="">Choose a city</option>
                  {cityOptions}
                </select>
                <Stepper
                  label="Refreshment rooms"
                  unit="room"
                  value={draft.refresh.rooms}
                  min={1}
                  max={50}
                  onChange={(rooms) => update((old) => changeRefresh(old, { cityId: old.refresh?.cityId ?? "", rooms }))}
                />
              </>
            )}
          </div>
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
