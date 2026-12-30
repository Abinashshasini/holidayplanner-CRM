"use client";

import { Hotel } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { SelectField, TextField } from "@/components/form";
import { Panel } from "@/components/panel";
import { addDays, formatDate, plural } from "@/lib/format";
import { changeAt, countNights, emptyOption, type OptionDraft, type StayDraft } from "@/lib/quote-draft";
import { mealPlans, type Hotel as HotelRow, type MealPlan } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import type { SectionProps } from "./quote-builder";

type Room = { roomType: string; mealPlan: MealPlan };

type StayProps = {
  title: string;
  hint: string;
  name: string;
  hotels: HotelRow[];
  stars?: number; // hotels with this many stars come first
  stay: StayDraft;
  startDate: string;
  nights: number;
  onChange: (change: Partial<StayDraft>) => void;
};

const HotelOptions = ({ hotels }: { hotels: HotelRow[] }) =>
  hotels.map((hotel) => (
    <option key={hotel.id} value={hotel.id}>
      {hotel.name}
      {hotel.stars ? ` (${hotel.stars} star)` : ""}
    </option>
  ));

function StayRow({ title, hint, name, hotels, stars, stay, startDate, nights, onChange }: StayProps) {
  const [showsSimilar, setShowsSimilar] = useState(stay.similar !== "");
  // Only rooms with a rate for every night of the stay come back
  const query = new URLSearchParams({ hotelId: stay.hotelId, startDate, nights: String(nights) });
  const rooms = useApi<Room[]>(stay.hotelId && startDate ? `/quotes/rooms?${query}` : null);

  const isReady = stay.hotelId !== "" && !rooms.loading && rooms.data !== undefined;
  const value = stay.roomType ? `${stay.mealPlan}|${stay.roomType}` : "";
  const values = isReady ? rooms.data!.map((room) => `${room.mealPlan}|${room.roomType}`) : [];
  const isGone = isReady && value !== "" && !values.includes(value);

  // With one room there is nothing to choose
  const only = isReady && values.length === 1 && value === "" ? rooms.data![0] : undefined;
  useEffect(() => {
    if (only) onChange({ roomType: only.roomType, mealPlan: only.mealPlan });
  });

  let note = rooms.error;
  if (isReady && values.length === 0) note = "This hotel has no price for these dates. Choose another one, or ask your admin.";
  else if (isGone) note = "This room has no price for the new dates. Choose another one.";
  else if (stay.hotelId && !startDate) note = "Choose the start date first.";

  function chooseRoom(text: string) {
    const [mealPlan, ...roomType] = text.split("|");
    onChange({ mealPlan: mealPlan as MealPlan | "", roomType: roomType.join("|") });
  }

  const best = hotels.filter((hotel) => hotel.stars === stars);
  const others = hotels.filter((hotel) => hotel.stars !== stars);

  return (
    <div className="gap-5 py-4 sm:flex">
      <div className="mb-2 shrink-0 sm:mb-0 sm:w-28 sm:pt-3">
        <p className="leading-tight font-medium">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{hint}</p>
      </div>
      <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-2">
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
              <option key={`${room.mealPlan}|${room.roomType}`} value={`${room.mealPlan}|${room.roomType}`}>
                {room.roomType}, {mealPlans[room.mealPlan].toLowerCase()}
              </option>
            ))}
        </SelectField>
        {showsSimilar ? (
          <div className="md:col-span-2">
            <TextField
              label="Or a similar hotel"
              name={`${name}-similar`}
              placeholder="If the first hotel is full"
              value={stay.similar}
              onChange={(event) => onChange({ similar: event.target.value })}
            />
          </div>
        ) : (
          stay.hotelId && (
            <Button variant="quiet" className="-mt-1 -ml-2 min-h-9! justify-self-start px-3!" onClick={() => setShowsSimilar(true)}>
              Add a similar hotel
            </Button>
          )
        )}
      </div>
    </div>
  );
}

export function HotelsSection({ draft, update, data }: SectionProps) {
  const { stops, refresh, startDate, options } = draft;
  const cityName = (id: string) => data.cities.find((city) => city.id === id)?.name ?? "City not chosen";
  const hotelsIn = (cityId: string) => data.hotels.filter((hotel) => hotel.cityId === cityId);

  const setOption = (index: number, change: (option: OptionDraft) => Partial<OptionDraft>) =>
    update((old) => ({ ...old, options: changeAt(old.options, index, change(old.options[index])) }));

  const startOf = (stop: number) => startDate && addDays(startDate, countNights(stops.slice(0, stop)));

  return (
    <Panel title="Hotels" icon={Hotel} hint="Give the customer one choice, or more to compare.">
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
                  <StayRow
                    title={cityName(refresh.cityId)}
                    hint="Refreshment room"
                    name={`option-${i}-refresh`}
                    hotels={hotelsIn(refresh.cityId).filter((hotel) => hotel.offersRefresh)}
                    stars={stars}
                    stay={option.refresh}
                    startDate={startDate}
                    nights={1}
                    onChange={(change) => setOption(i, (old) => ({ refresh: { ...old.refresh, ...change } }))}
                  />
                )}
                {stops.map((stop, s) => (
                  <StayRow
                    key={`${s}-${stop.cityId}`}
                    title={cityName(stop.cityId)}
                    hint={`${plural(stop.nights, "night")}${startDate ? `, ${formatDate(startOf(s)).replace(/ \d{4}$/, "")}` : ""}`}
                    name={`option-${i}-stay-${s}`}
                    hotels={hotelsIn(stop.cityId)}
                    stars={stars}
                    stay={option.stays[s]}
                    startDate={startOf(s)}
                    nights={stop.nights}
                    onChange={(change) => setOption(i, (old) => ({ stays: changeAt(old.stays, s, change) }))}
                  />
                ))}
              </div>
            </section>
          );
        })}
        <Button
          disabled={options.length >= 4}
          onClick={() =>
            update((old) => ({
              ...old,
              options: [...old.options, emptyOption(old.stops.length, old.options.length === 1 ? "4 star" : "")],
            }))
          }
        >
          Add another hotel choice
        </Button>
      </div>
    </Panel>
  );
}
