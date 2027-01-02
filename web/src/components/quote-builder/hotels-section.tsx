"use client";

import { BedDouble, Hotel, Plus, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { SelectField, TextField } from "@/components/form";
import { Panel } from "@/components/panel";
import { addDays, formatDate, plural } from "@/lib/format";
import { changeAt } from "@/lib/day-plan";
import { countNights, emptyOption, isSameCity, splitStop, type OptionDraft } from "@/lib/quote-draft";
import { countBeds, countSleepers, emptyStay, fitRooms, missingBeds, type StayDraft } from "@/lib/rooms";
import { mealPlans, type Hotel as HotelRow, type MealPlan } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import type { SectionProps } from "./quote-builder";
import { Stepper } from "./stepper";

type Room = { roomType: string; sleeps: number; mealPlan: MealPlan };

type LineProps = {
  name: string;
  hotels: HotelRow[];
  stars?: number; // hotels with this many stars come first
  stay: StayDraft;
  startDate: string;
  nights: number;
  hasRooms: boolean; // false for the room to freshen up: its number of rooms is at the top of the page
  onChange: (change: Partial<StayDraft>) => void;
  onRemove?: () => void;
};

const HotelOptions = ({ hotels }: { hotels: HotelRow[] }) =>
  hotels.map((hotel) => (
    <option key={hotel.id} value={hotel.id}>
      {hotel.name}
      {hotel.stars ? ` (${hotel.stars} star)` : ""}
    </option>
  ));

// One kind of room in one hotel: "4 triple rooms with breakfast"
function RoomLine({ name, hotels, stars, stay, startDate, nights, hasRooms, onChange, onRemove }: LineProps) {
  const [showsSimilar, setShowsSimilar] = useState(stay.similar !== "");
  // Only rooms with a rate for every night of the stay come back
  const query = new URLSearchParams({ hotelId: stay.hotelId, startDate, nights: String(nights) });
  const rooms = useApi<Room[]>(stay.hotelId && startDate ? `/quotes/rooms?${query}` : null);

  const isReady = stay.hotelId !== "" && !rooms.loading && rooms.data !== undefined;
  const valueOf = (room: { roomType: string; mealPlan: string }) => `${room.mealPlan}|${room.roomType}`;
  const value = stay.roomType ? valueOf(stay) : "";
  const values = isReady ? rooms.data!.map(valueOf) : [];
  const isGone = isReady && value !== "" && !values.includes(value);

  // With one room there is nothing to choose
  const only = isReady && values.length === 1 && value === "" ? rooms.data![0] : undefined;
  useEffect(() => {
    if (only) onChange(only);
  });

  let note = rooms.error;
  if (isReady && values.length === 0) note = "This hotel has no price for these dates. Choose another one, or ask your admin.";
  else if (isGone) note = "This room has no price for the new dates. Choose another one.";
  else if (stay.hotelId && !startDate) note = "Choose the start date first.";

  function chooseRoom(text: string) {
    const room = rooms.data?.find((item) => valueOf(item) === text);
    onChange(room ?? { mealPlan: "", roomType: "" });
  }

  const best = hotels.filter((hotel) => hotel.stars === stars);
  const others = hotels.filter((hotel) => hotel.stars !== stars);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <SelectField
        label="Hotel"
        name={`${name}-hotel`}
        value={stay.hotelId}
        hint={hotels.length === 0 ? "No hotel to choose here yet" : undefined}
        onChange={(event) => onChange({ hotelId: event.target.value, roomType: "", mealPlan: "" })}
      >
        <option value="">Choose a hotel</option>
        {best.length > 0 && others.length > 0 ? (
          <>
            <optgroup label={`${stars} star`}>
              <HotelOptions hotels={best} />
            </optgroup>
            <optgroup label="Other hotels">
              <HotelOptions hotels={others} />
            </optgroup>
          </>
        ) : (
          <HotelOptions hotels={hotels} />
        )}
      </SelectField>
      <SelectField
        label="Room and meals"
        name={`${name}-room`}
        value={isGone ? "" : value}
        hint={note}
        disabled={!isReady}
        onChange={(event) => chooseRoom(event.target.value)}
      >
        <option value="">{stay.hotelId ? "Choose a room" : "Choose the hotel first"}</option>
        {isReady &&
          rooms.data!.map((room) => (
            <option key={valueOf(room)} value={valueOf(room)}>
              {room.roomType}, for {room.sleeps}, {mealPlans[room.mealPlan].toLowerCase()}
            </option>
          ))}
      </SelectField>
      <div className="flex flex-wrap items-center gap-2.5 md:col-span-2">
        {hasRooms && (
          <>
            <Stepper label="Rooms" unit="room" value={stay.rooms} min={1} max={50} onChange={(next) => onChange({ rooms: next })} />
            <Stepper
              label="Extra beds"
              unit="extra bed"
              value={stay.extraBeds}
              max={stay.rooms * 2}
              onChange={(extraBeds) => onChange({ extraBeds })}
            />
          </>
        )}
        {stay.hotelId && !showsSimilar && (
          <Button variant="quiet" className="px-3!" onClick={() => setShowsSimilar(true)}>
            Name a similar hotel
          </Button>
        )}
        {onRemove && (
          <button
            type="button"
            aria-label="Remove these rooms"
            title="Remove"
            onClick={onRemove}
            className="ml-auto grid size-11 place-items-center rounded-box text-muted hover:bg-danger-soft hover:text-danger"
          >
            <X className="size-4.5" />
          </button>
        )}
      </div>
      {showsSimilar && (
        <div className="md:col-span-2">
          <TextField
            label="Or a similar hotel"
            name={`${name}-similar`}
            placeholder="If the first hotel is full"
            value={stay.similar}
            onChange={(event) => onChange({ similar: event.target.value })}
          />
        </div>
      )}
    </div>
  );
}

// One city on the left, its hotels and rooms on the right
const CityRow = ({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) => (
  <div className="gap-5 py-4 sm:flex">
    <div className="mb-2 shrink-0 sm:mb-0 sm:w-28 sm:pt-3">
      <p className="leading-tight font-medium">{title}</p>
      <p className="mt-0.5 text-sm text-muted">{hint}</p>
    </div>
    <div className="min-w-0 flex-1 space-y-4">{children}</div>
  </div>
);

// "17 of 18 people have a bed", because that is the easiest mistake with a big group
function BedCount({ lines, draft }: { lines: StayDraft[] } & Pick<SectionProps, "draft">) {
  if (lines.some((line) => !line.roomType)) return null;
  const sleepers = countSleepers(draft);
  const beds = countBeds(lines);
  const missing = missingBeds(lines, draft);
  const hasChildren = draft.childrenAges.some((age) => age < 12);
  return (
    <p
      className={`flex items-center gap-2 text-sm ${missing > 0 ? "rounded-box bg-danger-soft px-3 py-2 font-medium text-danger" : "text-muted"}`}
    >
      {missing > 0 ? <TriangleAlert aria-hidden className="size-4 shrink-0" /> : <BedDouble aria-hidden className="size-4 shrink-0" />}
      <span>
        {missing > 0
          ? `${beds} beds for ${plural(sleepers, "person").replace("persons", "people")}. Add a room or an extra bed.`
          : `Everyone has a bed${beds > sleepers ? `, and ${plural(beds - sleepers, "bed")} ${beds - sleepers === 1 ? "is" : "are"} free` : ""}.`}
        {hasChildren && " Children under 12 share."}
      </span>
    </p>
  );
}

export function HotelsSection({ draft, update, data }: SectionProps) {
  const { stops, refresh, startDate, options } = draft;
  const cityName = (id: string) => data.cities.find((city) => city.id === id)?.name ?? "City not chosen";
  const hotelsIn = (cityId: string) => data.hotels.filter((hotel) => hotel.cityId === cityId);

  const setOption = (index: number, change: (option: OptionDraft) => Partial<OptionDraft>, message?: string) =>
    update((old) => ({ ...old, options: changeAt(old.options, index, change(old.options[index])) }), message);

  const setLines = (option: number, stop: number, change: (lines: StayDraft[]) => StayDraft[], message?: string) =>
    setOption(option, (old) => ({ stays: old.stays.map((lines, s) => (s === stop ? change(lines) : lines)) }), message);

  const startOf = (stop: number) => startDate && addDays(startDate, countNights(stops.slice(0, stop)));

  return (
    <Panel title="Hotels and rooms" icon={Hotel} hint="Give the customer one choice, or more to compare.">
      <div className="space-y-6">
        {options.map((option, i) => {
          const stars = Number(option.name.match(/[1-5](?= star)/i)?.[0]) || undefined;
          return (
            <section key={i} id={`hotels-${i}`} aria-label={`Hotel choice ${i + 1}`} className="scroll-mt-28">
              <div className="flex items-end gap-3">
                <div className="min-w-0 flex-1">
                  <TextField
                    label={options.length > 1 ? `Name of choice ${i + 1}` : "Name of this choice"}
                    name={`option-${i}-name`}
                    maxLength={80}
                    placeholder="3 star, beach front"
                    value={option.name}
                    onChange={(event) => setOption(i, () => ({ name: event.target.value }))}
                  />
                </div>
                {options.length > 1 && (
                  <Button
                    variant="quiet"
                    className="mb-1 text-danger! hover:bg-danger-soft!"
                    onClick={() =>
                      update(
                        (old) => ({ ...old, options: old.options.filter((_, n) => n !== i) }),
                        `${option.name || "The choice"} is removed`,
                      )
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
              <div className="divide-y divide-line">
                {refresh && (
                  <CityRow title={cityName(refresh.cityId)} hint="To freshen up">
                    <RoomLine
                      name={`option-${i}-refresh`}
                      hotels={hotelsIn(refresh.cityId).filter((hotel) => hotel.offersRefresh)}
                      stars={stars}
                      stay={option.refresh}
                      startDate={startDate}
                      nights={1}
                      hasRooms={false}
                      onChange={(change) => setOption(i, (old) => ({ refresh: { ...old.refresh, ...change } }))}
                    />
                  </CityRow>
                )}
                {stops.map((stop, s) => {
                  const { cityId, nights } = stop;
                  if (cityId === null) return null; // on the train
                  const lines = option.stays[s];
                  const when = `${plural(nights, "night")}${startDate ? `, ${formatDate(startOf(s)).replace(/ \d{4}$/, "")}` : ""}`;
                  return (
                    <CityRow key={`${s}-${cityId}`} title={cityName(cityId)} hint={isSameCity(stops, s) ? `Next hotel, ${when}` : when}>
                      {lines.map((line, n) => (
                        <RoomLine
                          key={n}
                          name={`option-${i}-stay-${s}${n > 0 ? `-${n}` : ""}`}
                          hotels={hotelsIn(cityId)}
                          stars={stars}
                          stay={line}
                          startDate={startOf(s)}
                          nights={nights}
                          hasRooms
                          onChange={(change) =>
                            setLines(i, s, (old) => {
                              // Triple rooms in place of double rooms: fewer are needed
                              const isOtherSize = change.sleeps !== undefined && (change.sleeps !== old[n].sleeps || !old[n].roomType);
                              const beds = isOtherSize ? fitRooms(old, n, change.sleeps!, draft) : {};
                              return changeAt(old, n, { ...change, ...beds });
                            })
                          }
                          onRemove={
                            lines.length > 1
                              ? () => setLines(i, s, (old) => old.filter((_, index) => index !== n), "These rooms are removed")
                              : undefined
                          }
                        />
                      ))}
                      <BedCount lines={lines} draft={draft} />
                      <div className="-mt-1 -ml-3 flex flex-wrap">
                        {lines[0].roomType && lines.length < 8 && (
                          <Button
                            variant="quiet"
                            className="px-3!"
                            onClick={() =>
                              setLines(i, s, (old) => [
                                ...old,
                                { ...emptyStay({ rooms: 1, extraBeds: 0 }), hotelId: old[old.length - 1].hotelId },
                              ])
                            }
                          >
                            <Plus aria-hidden className="size-4" /> Another room type or hotel
                          </Button>
                        )}
                        {nights > 1 && stops.length < 10 && (
                          <Button
                            variant="quiet"
                            className="px-3!"
                            onClick={() =>
                              update((old) => splitStop(old, s), `${plural(nights - 1, "night")} here, then 1 night in the next hotel`)
                            }
                          >
                            Change hotel after {plural(nights - 1, "night")}
                          </Button>
                        )}
                      </div>
                    </CityRow>
                  );
                })}
              </div>
            </section>
          );
        })}
        <Button
          disabled={options.length >= 4}
          onClick={() =>
            update((old) => ({
              ...old,
              options: [...old.options, emptyOption(old.stops, old, old.options.length === 1 ? "4 star" : "")],
            }))
          }
        >
          Add another hotel choice
        </Button>
      </div>
    </Panel>
  );
}
