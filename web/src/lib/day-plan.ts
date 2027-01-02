import type { QuoteDraft, StopDraft } from "./quote-draft";
import type { City, DayTemplate, StepKind } from "./types";

// The plan of each day, step by step.
// The functions here never change a day: they return new ones.

export type StepDraft = { kind: StepKind; time: string; text: string };
export type DayDraft = { title: string; description: string; steps: StepDraft[] };
export type Spot = { day: number; index: number };

export const emptyDay = (): DayDraft => ({ title: "", description: "", steps: [] });
export const isEmptyDay = (day: DayDraft) => !day.title && !day.description && day.steps.length === 0;
export const placesOf = (day: DayDraft) => day.steps.filter((step) => step.kind === "place").map((step) => step.text);
export const placeStep = (text: string): StepDraft => ({ kind: "place", time: "", text });

export const changeAt = <T>(list: T[], index: number, change: Partial<T>) =>
  list.map((item, i) => (i === index ? { ...item, ...change } : item));

// ---- The steps we can write ourselves: pickup, breakfast, check-in, night and so on ----

type Trip = Pick<
  QuoteDraft,
  "stops" | "arrival" | "arrivalTime" | "departure" | "departureTime" | "refresh" | "hotelFirst" | "options" | "days"
>;

// In which stop they sleep after this day. -1 before the trip, and after the last night.
export function stopOfNight(stops: StopDraft[], night: number) {
  if (night < 0) return -1;
  let nights = 0;
  return stops.findIndex((stop) => night < (nights += stop.nights));
}

// What surely happens on this day, in full sentences that the customer reads.
// It follows from the cities, the hotels, the arrival, and where the places stand in the day.
export function frameOf(trip: Trip, day: number, cities: City[]): StepDraft[] {
  const { stops, refresh } = trip;
  const before = stopOfNight(stops, day - 1);
  const now = stopOfNight(stops, day);
  const nameOf = (id: string | null | undefined) => cities.find((city) => city.id === id)?.name;
  const inCity = (id: string | null | undefined) => (nameOf(id) ? ` in ${nameOf(id)}` : "");
  const isTrain = (stop: number) => stop >= 0 && stops[stop].cityId === null;
  const changesHotel = before !== now;

  // Do they visit places before the check-in, or after it?
  const { steps: plan } = trip.days[day];
  const hasPlaces = plan.some((step) => step.kind === "place");
  const checkin = plan.findIndex((step) => step.kind === "checkin");
  const visitsFirst = checkin < 0 ? hasPlaces && !isHotelFirst(trip, day) : plan.slice(0, checkin).some((step) => step.kind === "place");
  const visitsLater = checkin < 0 ? hasPlaces && isHotelFirst(trip, day) : plan.slice(checkin).some((step) => step.kind === "place");

  const steps: StepDraft[] = [];
  const add = (kind: StepKind, text: string, more: string | false = false, time = "") =>
    steps.push({ kind, time, text: more ? `${text} ${more}` : text });

  if (before < 0) {
    const then = refresh
      ? "Then we drive you to a hotel to freshen up."
      : visitsFirst
        ? "Then the tour starts with the visits below."
        : now >= 0 && !isTrain(now) && `Then we drive you to your hotel${inCity(stops[now].cityId)}.`;
    const welcome = `Pickup at ${trip.arrival.trim() || "the airport or station"}. Our tour executive meets you there and welcomes you with a welcome kit.`;
    add("pickup", welcome, then, trip.arrivalTime);
    if (refresh)
      add("freshen", `Freshen up at a hotel${inCity(refresh.cityId)}.`, visitsFirst && "After some rest we start with the visits below.");
  } else if (isTrain(before)) {
    if (!isTrain(now)) {
      add(
        "pickup",
        `Pickup at the station${now < 0 ? "" : inCity(stops[now].cityId)}.`,
        now >= 0 && !visitsFirst && "Then we drive you to your hotel.",
      );
    }
  } else {
    // Breakfast only when it is in the price of every hotel choice
    const hasBreakfast = trip.options.every((option) => option.stays[before]?.every((line) => line.mealPlan !== "EP"));
    if (hasBreakfast)
      add("breakfast", "Breakfast at the hotel.", hasPlaces && !changesHotel && "After breakfast we leave for the visits of the day.");
    const next = now >= 0 ? stops[now].cityId : null;
    const luggage = visitsFirst && "Your luggage stays in the car while we visit the places below.";
    if (changesHotel && next && next !== stops[before].cityId) {
      add("checkout", `Check out of the hotel and drive to ${nameOf(next)}.`, visitsFirst && "On the way we visit the places below.");
    } else if (changesHotel && next) {
      add("checkout", luggage ? "Check out of the hotel." : "Check out and move to the next hotel.", luggage);
    } else if (changesHotel) add("checkout", "Check out of the hotel.", luggage);
  }

  if (now < 0) {
    const drop = `Drop at ${trip.departure.trim() || "the airport or station"}.`;
    add("drop", drop, "Your tour with Holiday Planner ends here. Thank you for travelling with us.", trip.departureTime);
  } else if (isTrain(now)) {
    if (changesHotel) add("drop", "Drop at the station for the night train.");
    add("night", "Overnight on the train.");
  } else {
    const city = inCity(stops[now].cityId);
    if (changesHotel)
      add("checkin", `Check in at your hotel${city} and freshen up.`, visitsLater && "After some rest we go out for the visits below.");
    const comesBack = visitsLater || (hasPlaces && !changesHotel);
    add(
      "night",
      comesBack ? `Return to the hotel. Overnight stay${city}.` : city ? `Overnight stay${city}.` : "Overnight stay at the hotel.",
    );
  }
  return steps;
}

// Kind words for the guest that say nothing to the driver
const guestTalk = [
  /Our tour executive meets you there and welcomes you with a welcome kit\./,
  /Our team welcomes you with a welcome kit\./,
  /Then we drive you to (a hotel to freshen up|your hotel( in [^.]+)?)\./,
  /Then the tour starts with the visits below\./,
  /After some rest we (start with|go out for) the visits below\./,
  /After breakfast we leave for the visits of the day\./,
  /Your luggage stays in the car while we visit the places below\./,
  /On the way we visit the places below\./,
  /Your tour with Holiday Planner ends here\. Thank you for travelling with us\./,
  /End of the tour\./,
];

export const withoutGuestTalk = (text: string) =>
  guestTalk
    .reduce((rest, sentence) => rest.replace(sentence, ""), text)
    .replace(/\s+/g, " ")
    .trim();

// The few words that older quotes and the packages have. They are ours too, so we may replace them.
const shortWords: Partial<Record<StepKind, RegExp>> = {
  pickup: /^Pickup at .*(welcome kit\.|station( in .+)?)$/,
  breakfast: /^Breakfast at the hotel$/,
  freshen: /^Freshen up at a hotel( in .+)?$/,
  checkout: /^Check out (of the hotel|and (drive|move) to .+)$/,
  checkin: /^Check in at your hotel( in .+)?$/,
  drop: /^(Drop at .+\. End of the tour\.|Drop at the station for the night train|End of your tour)$/,
  night: /^Night (in .+|on the train|at the hotel)$/,
};
const isShort = (step: StepDraft) => Boolean(shortWords[step.kind]?.test(step.text));

// A package has the few words above. This writes the full sentences for these travellers.
export const writeFrames = <T extends Trip>(trip: T, cities: City[]): T => ({
  ...trip,
  days: trip.days.map((day, i) => {
    const frame = frameOf(trip, i, cities);
    return {
      ...day,
      steps: day.steps.map((step) => (isShort(step) ? (frame.find(({ kind }) => kind === step.kind) ?? step) : step)),
    };
  }),
});

// The usual order of a day
const order: StepKind[] = ["pickup", "breakfast", "freshen", "checkout", "place", "checkin", "drop", "night"];

function insertStep(steps: StepDraft[], step: StepDraft, isHotelFirst: boolean) {
  const rank = ({ kind }: StepDraft) => {
    if (kind === "note") return order.indexOf("place");
    if (kind === "checkin" && isHotelFirst) return order.indexOf("place") - 0.5;
    return order.indexOf(kind);
  };
  const index = steps.findIndex((other) => rank(other) > rank(step));
  return index < 0 ? [...steps, step] : steps.toSpliced(index, 0, step);
}

const isHotelFirst = (trip: Trip, day: number) => day === 0 && trip.hotelFirst && !trip.refresh;

// Where a new place or a new step goes: after the places that are there already, and before the hotel
export function spotFor(trip: Trip, day: number, kind: "place" | "note" = "place") {
  const { steps } = trip.days[day];
  const last = steps.findLastIndex((step) => step.kind === "place" || step.kind === kind);
  if (last >= 0) return last + 1;
  return insertStep(steps, { kind, time: "", text: "" }, isHotelFirst(trip, day)).findIndex(
    (step) => step.text === "" && step.kind === kind,
  );
}

const isAutomatic = (step: StepDraft) => step.kind !== "place" && step.kind !== "note";

// Another city, arrival or hotel changes what surely happens on a day. Only that part of the plan changes:
// what someone wrote by hand stays, and a step that someone removed does not come back.
export function fitFrames<T extends Trip>(old: T, next: T, cities: City[]): T {
  const days = next.days.map((day, i) => {
    if (isEmptyDay(day)) return day; // its steps come together with its plan
    // A new night in the middle moves the later days, so look where this day was before
    const was = old.days.includes(day) ? old.days.indexOf(day) : i;
    const isNew = !old.days[was] || isEmptyDay(old.days[was]);
    if (isNew && day.steps.some(isAutomatic)) return day; // from a package, and complete
    const before = isNew ? [] : frameOf(old, was, cities);
    const needed = frameOf(next, i, cities);
    const hotelFirst = isHotelFirst(next, i);
    const has = (list: StepDraft[], { kind }: StepDraft) => list.some((step) => step.kind === kind);

    // 1. The right steps, in the right order
    let steps = day.steps.filter((step) => !has(before, step) || has(needed, step));
    for (const step of needed) {
      if (!has(before, step) && !has(steps, step)) steps = insertStep(steps, step, hotelFirst);
    }
    // "Hotel first" or "sightseeing first" moves the check-in
    const checkin = steps.find(({ kind }) => kind === "checkin");
    if (checkin && !isNew && hotelFirst !== isHotelFirst(old, was)) {
      steps = insertStep(
        steps.filter((step) => step !== checkin),
        checkin,
        hotelFirst,
      );
    }

    // 2. The right words. They depend on the order, so they come last.
    const after = frameOf({ ...next, days: changeAt(next.days, i, { steps }) }, i, cities);
    const written = steps.map((mine) => {
      const now = after.find(({ kind }) => kind === mine.kind);
      if (!now) return mine;
      const then = before.find(({ kind }) => kind === mine.kind) ?? needed.find(({ kind }) => kind === mine.kind)!;
      const isOurs = mine.text === then.text || (isShort(mine) && now.text !== then.text);
      const text = isOurs ? now.text : mine.text;
      const time = mine.time === then.time ? now.time : mine.time;
      return text === mine.text && time === mine.time ? mine : { ...mine, text, time };
    });
    const isSame = written.length === day.steps.length && written.every((step, n) => step === day.steps[n]);
    return isSame ? day : { ...day, steps: written };
  });
  return { ...next, days };
}

// Steps that usually happen on this day, but are not in the plan now
export const missingSteps = (trip: Trip, day: number, cities: City[]) =>
  frameOf(trip, day, cities).filter((step) => !trip.days[day].steps.some(({ kind }) => kind === step.kind));

export const addStep = (trip: Trip, day: number, step: StepDraft): DayDraft[] =>
  changeAt(trip.days, day, {
    steps: isAutomatic(step)
      ? insertStep(trip.days[day].steps, step, isHotelFirst(trip, day))
      : trip.days[day].steps.toSpliced(spotFor(trip, day, step.kind as "place" | "note"), 0, step),
  });

// ---- Ready-made days ----

// The second day with the same name becomes "Puri sightseeing (part 2)"
function nextTitle(days: DayDraft[], title: string) {
  const base = title.replace(/ \(part \d+\)$/, "");
  const count = days.filter((day) => day.title === base || day.title.startsWith(`${base} (part `)).length;
  return count > 0 ? `${base} (part ${count + 1})` : base;
}

// What a ready-made day would bring to this day. A place that is on another day already is left out.
// When nothing is left, the plan is shared with the day that has most of its places.
export function planFor(days: DayDraft[], index: number, template: DayTemplate) {
  const names = template.places.map((place) => place.name);
  const others = days.map((day, i) => (i === index ? [] : placesOf(day).filter((place) => names.includes(place))));
  const left = names.filter((name) => !others.some((places) => places.includes(name)));
  if (left.length > 0 || names.length === 0) return { places: left, total: names.length };
  const shareWith = others.reduce((best, places, i) => (places.length > others[best].length ? i : best), 0);
  const theirs = others[shareWith];
  return { places: theirs.slice(Math.ceil(theirs.length / 2)), total: names.length, shareWith };
}

// Another plan for a day: other places, but the same pickup, breakfast and hotel
export function replacePlan(trip: Trip, index: number, plan: { title: string; description?: string; places?: string[] }): DayDraft[] {
  const { title, description = "", places = [] } = plan;
  const kept = trip.days[index].steps.filter(isAutomatic);
  const days = changeAt(trip.days, index, { title, description, steps: kept });
  const spot = spotFor({ ...trip, days }, index);
  return changeAt(days, index, { steps: kept.toSpliced(spot, 0, ...places.map(placeStep)) });
}

export function choosePlan(trip: Trip, index: number, template: DayTemplate): DayDraft[] {
  const { days } = trip;
  const { places, shareWith } = planFor(days, index, template);
  const title = nextTitle(
    days.filter((_, i) => i !== index),
    template.title,
  );
  const next = replacePlan(trip, index, { title, description: template.description ?? "", places });
  if (shareWith === undefined) return next;
  return changeAt(next, shareWith, { steps: withoutPlaces(days[shareWith].steps, places) });
}

// ---- Moving things around ----

const withoutPlaces = (steps: StepDraft[], places: string[]) =>
  steps.filter((step) => step.kind !== "place" || !places.includes(step.text));

// Puts a step somewhere else, on the same day or on another one. Without an index it goes after the other places.
export function moveStep(trip: Trip, from: Spot, to: { day: number; index?: number }): DayDraft[] {
  const { days } = trip;
  const step = days[from.day].steps[from.index];
  const without = changeAt(days, from.day, { steps: days[from.day].steps.toSpliced(from.index, 1) });
  const target = without[to.day];
  // The other day has this place already
  if (from.day !== to.day && step.kind === "place" && placesOf(target).includes(step.text)) return without;
  let index = to.index ?? spotFor({ ...trip, days: without }, to.day);
  // Taking it out moved everything after it one spot up
  if (from.day === to.day && to.index !== undefined && to.index > from.index) index--;
  return changeAt(without, to.day, {
    title: target.title || nextTitle(days, days[from.day].title),
    steps: target.steps.toSpliced(index, 0, step),
  });
}

export const removeStep = (days: DayDraft[], { day, index }: Spot) => changeAt(days, day, { steps: days[day].steps.toSpliced(index, 1) });

// One place stays. All the others go to the next day, or away when this is the last day.
export function keepOnly(trip: Trip, { day, index }: Spot): DayDraft[] {
  const { days } = trip;
  const { title, steps } = days[day];
  const rest = placesOf(days[day]).filter((place) => place !== steps[index].text);
  const next = changeAt(days, day, { steps: withoutPlaces(steps, rest) });
  const target = days[day + 1];
  if (!target) return next;
  const first = target.steps.findIndex((step) => step.kind === "place");
  const spot = first >= 0 ? first : spotFor(trip, day + 1);
  const moved = rest.filter((place) => !placesOf(target).includes(place)).map(placeStep);
  return changeAt(next, day + 1, { title: target.title || nextTitle(days, title), steps: target.steps.toSpliced(spot, 0, ...moved) });
}

// "5:00 pm" before "10:00 am" is a mistake that the customer would see
export function areTimesInOrder(steps: StepDraft[]) {
  const times = steps.map((step) => step.time).filter(Boolean);
  return times.every((time, i) => i === 0 || times[i - 1] <= time);
}
