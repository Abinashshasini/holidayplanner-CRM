import { addDays, plural } from "./format";
import type { City, DayTemplate, Enquiry, MealPlan, Quote } from "./types";

// What the quote builder keeps in memory while someone fills it in.
// The functions here never change a draft: they return a new one.

export type StayDraft = { hotelId: string; roomType: string; mealPlan: MealPlan | ""; similar: string };
export type OptionDraft = { name: string; stays: StayDraft[]; refresh: StayDraft; discount: number };
export type DayDraft = { title: string; description: string; places: string[] };
export type StopDraft = { cityId: string; nights: number };

export type QuoteDraft = {
  enquiryId: string;
  title: string;
  message: string;
  startDate: string;
  validUntil: string;
  adults: number;
  childrenAges: number[];
  rooms: number;
  extraBeds: number;
  arrival: string;
  departure: string;
  stops: StopDraft[];
  refresh: { cityId: string; rooms: number } | null;
  days: DayDraft[];
  vehicle: { vehicleId: string; count: number; days: number } | null;
  options: OptionDraft[];
};

const emptyStay = (): StayDraft => ({ hotelId: "", roomType: "", mealPlan: "", similar: "" });
const emptyDay = (): DayDraft => ({ title: "", description: "", places: [] });

export const countNights = (stops: { nights: number }[]) => stops.reduce((sum, stop) => sum + stop.nights, 0);

// A child under 12 shares the parents' bed. Everyone else needs one.
// Two sleep in a room, and a third gets an extra bed.
export function suggestRooms(adults: number, childrenAges: number[]) {
  const sleepers = adults + childrenAges.filter((age) => age >= 12).length;
  const rooms = Math.max(Math.ceil(adults / 2), Math.ceil(sleepers / 3));
  return { rooms, extraBeds: Math.max(0, sleepers - rooms * 2) };
}

export const emptyOption = (stops: number, name: string): OptionDraft => ({
  name,
  stays: Array.from({ length: stops }, emptyStay),
  refresh: emptyStay(),
  discount: 0,
});

// "Puri and Bhubaneswar" on the enquiry becomes two stops, so nobody types it again.
// Only cities with a hotel count, because these are the places where they sleep.
function stopsFromText(text: string, nights: number, cities: City[]): StopDraft[] {
  const at = (city: City) => text.toLowerCase().indexOf(city.name.toLowerCase());
  const found = cities
    .filter((city) => at(city) >= 0)
    .sort((a, b) => at(a) - at(b))
    .slice(0, nights);
  if (found.length === 0) return [{ cityId: "", nights }];
  const each = Math.floor(nights / found.length);
  const extra = nights % found.length;
  return found.map((city, i) => ({ cityId: city.id, nights: each + (i < extra ? 1 : 0) }));
}

export function draftFromEnquiry(enquiry: Enquiry, validUntil: string, hotelCities: City[]): QuoteDraft {
  const nights = Math.min(enquiry.nights ?? 2, 30);
  const stops = stopsFromText(enquiry.destination ?? "", nights, hotelCities);
  return {
    enquiryId: enquiry.id,
    title: enquiry.destination ? `${enquiry.destination} tour` : "",
    message: "",
    startDate: enquiry.startDate ?? "",
    validUntil,
    adults: enquiry.adults,
    childrenAges: enquiry.childrenAges,
    ...suggestRooms(enquiry.adults, enquiry.childrenAges),
    arrival: "",
    departure: "",
    stops,
    refresh: null,
    days: Array.from({ length: nights + 1 }, emptyDay),
    vehicle: { vehicleId: "", count: 1, days: nights + 1 },
    options: [emptyOption(stops.length, enquiry.hotelStars ? `${enquiry.hotelStars} star` : "3 star")],
  };
}

export function draftFromQuote(quote: Quote): QuoteDraft {
  const toStay = (stay: Quote["options"][number]["stays"][number]): StayDraft => ({
    hotelId: stay.hotelId,
    roomType: stay.roomType,
    mealPlan: stay.mealPlan,
    similar: stay.similar.join(", "),
  });
  return {
    enquiryId: quote.enquiryId,
    title: quote.title,
    message: quote.message ?? "",
    startDate: quote.startDate,
    validUntil: quote.validUntil,
    adults: quote.adults,
    childrenAges: quote.childrenAges,
    rooms: quote.rooms,
    extraBeds: quote.extraBeds,
    arrival: quote.arrival ?? "",
    departure: quote.departure ?? "",
    stops: quote.stops.map(({ cityId, nights }) => ({ cityId, nights })),
    refresh: quote.refresh && { cityId: quote.refresh.cityId, rooms: quote.refresh.rooms },
    days: quote.days.map((day) => ({
      title: day.title,
      description: day.description ?? "",
      places: day.places,
    })),
    vehicle: quote.vehicle && {
      vehicleId: quote.vehicle.vehicleId,
      count: quote.vehicle.count,
      days: quote.vehicle.days,
    },
    options: quote.options.map((option) => ({
      name: option.name,
      stays: option.stays.map(toStay),
      refresh: option.refresh ? toStay(option.refresh) : emptyStay(),
      discount: option.price.discount,
    })),
  };
}

// The number of days must always be nights + 1, and the car usually stays for all of them
function fitDays(draft: QuoteDraft, stops: StopDraft[]): Pick<QuoteDraft, "stops" | "days" | "vehicle"> {
  const oldLength = draft.days.length;
  const length = countNights(stops) + 1;
  const { vehicle } = draft;
  return {
    stops,
    days: Array.from({ length }, (_, i) => draft.days[i] ?? emptyDay()),
    vehicle: vehicle && {
      ...vehicle,
      days: vehicle.days === oldLength ? length : Math.min(vehicle.days, length),
    },
  };
}

export function changeStop(draft: QuoteDraft, index: number, change: Partial<StopDraft>): QuoteDraft {
  const stops = draft.stops.map((stop, i) => (i === index ? { ...stop, ...change } : stop));
  const cityChanged = change.cityId !== undefined && change.cityId !== draft.stops[index].cityId;
  return {
    ...draft,
    ...fitDays(draft, stops),
    // A hotel in the old city makes no sense in the new one
    options: cityChanged
      ? draft.options.map((option) => ({
          ...option,
          stays: option.stays.map((stay, i) => (i === index ? emptyStay() : stay)),
        }))
      : draft.options,
  };
}

export function addStop(draft: QuoteDraft): QuoteDraft {
  return {
    ...draft,
    ...fitDays(draft, [...draft.stops, { cityId: "", nights: 1 }]),
    options: draft.options.map((option) => ({ ...option, stays: [...option.stays, emptyStay()] })),
  };
}

export function removeStop(draft: QuoteDraft, index: number): QuoteDraft {
  return {
    ...draft,
    ...fitDays(
      draft,
      draft.stops.filter((_, i) => i !== index),
    ),
    options: draft.options.map((option) => ({ ...option, stays: option.stays.filter((_, i) => i !== index) })),
  };
}

export function changeRefresh(draft: QuoteDraft, refresh: QuoteDraft["refresh"]): QuoteDraft {
  const cityChanged = refresh?.cityId !== draft.refresh?.cityId;
  return {
    ...draft,
    refresh,
    options: cityChanged ? draft.options.map((option) => ({ ...option, refresh: emptyStay() })) : draft.options,
  };
}

export const changeAt = <T>(list: T[], index: number, change: Partial<T>) =>
  list.map((item, i) => (i === index ? { ...item, ...change } : item));

export const isEmptyDay = (day: DayDraft) => !day.title && !day.description && day.places.length === 0;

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
  const others = days.map((day, i) => (i === index ? [] : day.places.filter((place) => names.includes(place))));
  const left = names.filter((name) => !others.some((places) => places.includes(name)));
  if (left.length > 0 || names.length === 0) return { places: left, total: names.length };
  const shareWith = others.reduce((best, places, i) => (places.length > others[best].length ? i : best), 0);
  const theirs = others[shareWith];
  return { places: theirs.slice(Math.ceil(theirs.length / 2)), total: names.length, shareWith };
}

export function choosePlan(days: DayDraft[], index: number, template: DayTemplate): DayDraft[] {
  const { places, shareWith } = planFor(days, index, template);
  const others = days.filter((_, i) => i !== index);
  const next = changeAt(days, index, { title: nextTitle(others, template.title), description: template.description ?? "", places });
  if (shareWith === undefined) return next;
  return changeAt(next, shareWith, { places: days[shareWith].places.filter((place) => !places.includes(place)) });
}

export type Spot = { day: number; index: number };

// Puts a place somewhere else, on the same day or on another one
export function movePlace(days: DayDraft[], from: Spot, to: Spot): DayDraft[] {
  const place = days[from.day].places[from.index];
  const without = days.map((day, i) => (i === from.day ? { ...day, places: day.places.filter((_, n) => n !== from.index) } : day));
  const target = without[to.day];
  if (target.places.includes(place)) return without; // the other day has it already
  // Taking it out moved everything after it one spot to the left
  const index = from.day === to.day && to.index > from.index ? to.index - 1 : to.index;
  return changeAt(without, to.day, {
    title: target.title || nextTitle(days, days[from.day].title),
    places: [...target.places.slice(0, index), place, ...target.places.slice(index)],
  });
}

export const removePlace = (days: DayDraft[], { day, index }: Spot) =>
  changeAt(days, day, { places: days[day].places.filter((_, i) => i !== index) });

// One place stays. All the others go to the next day, or away when this is the last day.
export function keepOnly(days: DayDraft[], { day, index }: Spot): DayDraft[] {
  const { title, places } = days[day];
  const next = changeAt(days, day, { places: [places[index]] });
  const target = days[day + 1];
  if (!target) return next;
  const rest = places.filter((place, i) => i !== index && !target.places.includes(place));
  return changeAt(next, day + 1, { title: target.title || nextTitle(days, title), places: [...rest, ...target.places] });
}

// Which stop the guests sleep in on this day. The last day has none.
export function cityIdOfDay(stops: StopDraft[], day: number) {
  let nights = 0;
  for (const stop of stops) {
    nights += stop.nights;
    if (day < nights) return stop.cityId;
  }
  return null;
}

const staysAreReady = (stays: StayDraft[]) => stays.every((stay) => stay.hotelId && stay.roomType && stay.mealPlan);

export type Todo = { id: string; text: string }; // the id is also the id of the part of the page

// Everything that is still missing, from the top of the page to the bottom
export function findTodos(draft: QuoteDraft): Todo[] {
  const todos: Todo[] = [];
  const add = (id: string, text: string) => todos.push({ id, text });

  if (!draft.title.trim()) add("title", "Give the trip a name");
  if (!draft.startDate) add("start", "Choose the start date");
  draft.stops.forEach((stop, i) => !stop.cityId && add(`city-${i}`, draft.stops.length > 1 ? `Choose city ${i + 1}` : "Choose the city"));
  if (draft.extraBeds > draft.rooms * 2) add("rooms", "Add a room, or take away an extra bed");
  if (draft.refresh && !draft.refresh.cityId) add("more", "Choose the city of the refreshment room");
  if (!draft.validUntil) add("more", "Choose until when the price is good");
  draft.days.forEach((day, i) => !day.title.trim() && add(`day-${i}`, `Choose a plan for day ${i + 1}`));
  draft.options.forEach((option, i) => {
    const which = draft.options.length > 1 ? ` for choice ${i + 1}` : "";
    if (!option.name.trim()) add(`hotels-${i}`, `Give hotel choice ${i + 1} a name`);
    const stays = draft.refresh ? [option.refresh, ...option.stays] : option.stays;
    if (stays.some((stay) => !stay.hotelId)) add(`hotels-${i}`, `Choose the hotel${which}`);
    else if (!staysAreReady(stays)) add(`hotels-${i}`, `Choose the room${which}`);
  });
  if (draft.vehicle && !draft.vehicle.vehicleId) add("car", "Choose a car");
  return todos;
}

const splitList = (text: string, separator: RegExp) =>
  text
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);

const orNull = (text: string) => text.trim() || null;

// The body for the API. It holds choices only: the API finds every price itself.
export function toQuoteInput(draft: QuoteDraft) {
  const toStay = (stay: StayDraft) => ({ ...stay, similar: splitList(stay.similar, /,|\n/) });
  return {
    ...draft,
    message: orNull(draft.message),
    arrival: orNull(draft.arrival),
    departure: orNull(draft.departure),
    days: draft.days.map((day) => ({
      title: day.title,
      description: orNull(day.description),
      places: day.places,
    })),
    options: draft.options.map((option) => ({
      name: option.name,
      stays: option.stays.map(toStay),
      refresh: draft.refresh ? toStay(option.refresh) : null,
      discount: option.discount,
    })),
  };
}

export const tripDates = (draft: QuoteDraft) => {
  const nights = countNights(draft.stops);
  return {
    nights,
    label: `${plural(nights, "night")}, ${plural(nights + 1, "day")}`,
    endDate: draft.startDate && addDays(draft.startDate, nights),
  };
};

// "Puri and Bhubaneswar tour", so nobody has to think of a name
export function suggestTitle(draft: QuoteDraft, cities: { id: string; name: string }[]) {
  const names = draft.stops.map((stop) => cities.find((city) => city.id === stop.cityId)?.name).filter((name) => name !== undefined);
  const unique = [...new Set(names)];
  if (unique.length === 0) return "";
  const last = unique.pop();
  return `${unique.length > 0 ? `${unique.join(", ")} and ${last}` : last} tour`;
}
