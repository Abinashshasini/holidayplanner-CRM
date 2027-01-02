import { emptyDay, fitFrames, writeFrames, type DayDraft } from "./day-plan";
import { addDays, plural } from "./format";
import { emptyStay, fitRooms, suggestRooms, type StayDraft } from "./rooms";
import type { City, Enquiry, PackagePlan, Quote, QuoteStop } from "./types";

// What the quote builder keeps in memory while someone fills it in.
// The functions here never change a draft: they return a new one.

export type OptionDraft = {
  name: string;
  stays: StayDraft[][]; // for each stop: one line for each kind of room
  refresh: StayDraft;
  roundTo: number | null;
  discount: number;
};
export type StopDraft = { cityId: string | null; nights: number }; // "" = not chosen yet, null = a night on the train

export type QuoteDraft = {
  enquiryId: string;
  title: string;
  message: string;
  startDate: string;
  validUntil: string;
  adults: number;
  childrenAges: number[];
  arrival: string;
  arrivalTime: string;
  departure: string;
  departureTime: string;
  hotelFirst: boolean; // on the first day: to the hotel, or sightseeing first
  stops: StopDraft[];
  refresh: { cityId: string; rooms: number } | null;
  days: DayDraft[];
  vehicle: { vehicleId: string; count: number; days: number } | null;
  options: OptionDraft[];
};

export const countNights = (stops: { nights: number }[]) => stops.reduce((sum, stop) => sum + stop.nights, 0);

type Travellers = Pick<QuoteDraft, "adults" | "childrenAges">;

// The hotels of one stop before anyone chose them. On the train there are none.
const emptyStays = (stop: StopDraft, travellers: Travellers) => (stop.cityId === null ? [] : [emptyStay(suggestRooms(travellers))]);

export const emptyOption = (stops: StopDraft[], travellers: Travellers, name: string): OptionDraft => ({
  name,
  stays: stops.map((stop) => emptyStays(stop, travellers)),
  refresh: emptyStay({ rooms: 1, extraBeds: 0 }),
  roundTo: null,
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
    arrival: "",
    arrivalTime: "",
    departure: "",
    departureTime: "",
    hotelFirst: true,
    stops,
    refresh: null,
    days: Array.from({ length: nights + 1 }, emptyDay),
    vehicle: { vehicleId: "", count: 1, days: nights + 1 },
    options: [emptyOption(stops, enquiry, enquiry.hotelStars ? `${enquiry.hotelStars} star` : "3 star")],
  };
}

const roundedPrice = ({ calculated = 0, quoted = 0 }: Quote["options"][number]["price"]) => (quoted > calculated ? quoted : null);

// Clean prices above this one. 46,137 gives 47,000, 49,000 and 50,000.
export function roundUpChoices(price: number) {
  const next = (step: number, end = 0) => Math.floor((price - end) / step + 1) * step + end;
  const [first, ...rest] = [...new Set([next(1000), next(5000), next(10_000, 9000)])].sort((a, b) => a - b);
  // A jump of more than 20% would surprise the customer
  return [first, ...rest.filter((choice) => choice <= price * 1.2)];
}

// Day 1 shows if they go to the hotel first
export function startsAtHotel(steps: { kind: string }[]) {
  const checkin = steps.findIndex((step) => step.kind === "checkin");
  const place = steps.findIndex((step) => step.kind === "place");
  return checkin < 0 || place < 0 || checkin < place;
}

const toDayDrafts = (days: PackagePlan["days"]): DayDraft[] =>
  days.map(({ title, description, steps }) => ({
    title,
    description: description ?? "",
    steps: steps.map(({ kind, time, text }) => ({ kind, time: time ?? "", text })),
  }));

export function draftFromQuote(quote: Quote): QuoteDraft {
  const toStay = ({
    hotelId,
    roomType,
    sleeps,
    mealPlan,
    rooms,
    extraBeds,
    similar,
  }: Quote["options"][number]["stays"][number][number]) => ({
    hotelId,
    roomType,
    sleeps,
    mealPlan,
    rooms,
    extraBeds,
    similar: similar.join(", "),
  });
  return {
    enquiryId: quote.enquiryId,
    title: quote.title,
    message: quote.message ?? "",
    startDate: quote.startDate,
    validUntil: quote.validUntil,
    adults: quote.adults,
    childrenAges: quote.childrenAges,
    arrival: quote.arrival ?? "",
    arrivalTime: quote.arrivalTime ?? "",
    departure: quote.departure ?? "",
    departureTime: quote.departureTime ?? "",
    hotelFirst: startsAtHotel(quote.days[0].steps),
    stops: quote.stops.map(({ cityId, nights }) => ({ cityId, nights })),
    refresh: quote.refresh && { cityId: quote.refresh.cityId, rooms: quote.refresh.rooms },
    days: toDayDrafts(quote.days),
    vehicle: quote.vehicle && {
      vehicleId: quote.vehicle.vehicleId,
      count: quote.vehicle.count,
      days: quote.vehicle.days,
    },
    options: quote.options.map((option) => ({
      name: option.name,
      stays: option.stays.map((lines) => lines.map(toStay)),
      refresh: option.refresh ? toStay(option.refresh) : emptyStay({ rooms: 1, extraBeds: 0 }),
      roundTo: roundedPrice(option.price),
      discount: option.price.discount,
    })),
  };
}

// A package brings the cities and the days. Who travels, when, and how they arrive stays.
export function applyPackage(draft: QuoteDraft, plan: PackagePlan, cities: City[]): QuoteDraft {
  const isKnown = (stop: QuoteStop) => stop.cityId === null || cities.some((city) => city.id === stop.cityId);
  const stops = plan.stops.map((stop) => ({ cityId: isKnown(stop) ? stop.cityId : "", nights: stop.nights }));
  const asPackage: QuoteDraft = {
    ...draft,
    ...fitDays(draft, stops, 0),
    days: toDayDrafts(plan.days),
    options: draft.options.map((option) => ({ ...option, stays: stops.map((stop) => emptyStays(stop, draft)) })),
    arrival: plan.arrival ?? "",
    arrivalTime: "",
    departure: plan.departure ?? "",
    departureTime: "",
    refresh: null,
    hotelFirst: startsAtHotel(plan.days[0].steps),
  };
  // "Pickup at the airport" in the package becomes the place where these people arrive
  const { arrivalTime, departureTime, refresh } = draft;
  const arrival = draft.arrival || asPackage.arrival;
  const departure = draft.departure || asPackage.departure;
  const next = { ...asPackage, arrival, arrivalTime, departure, departureTime, refresh };
  return writeFrames(fitFrames(asPackage, next, cities), cities);
}

// The number of days must always be nights + 1, and the car usually stays for all of them.
// One more night in Puri is one more day in Puri: the day of driving on and the last day stay what they are.
function fitDays(draft: QuoteDraft, stops: StopDraft[], stop: number): Pick<QuoteDraft, "stops" | "days" | "vehicle"> {
  const oldLength = draft.days.length;
  const length = countNights(stops) + 1;
  const end = countNights(draft.stops.slice(0, stop + 1)); // the day they leave this stop
  const more = length - oldLength;
  const days =
    more >= 0 ? draft.days.toSpliced(end, 0, ...Array.from({ length: more }, emptyDay)) : draft.days.toSpliced(end + more, -more);
  const { vehicle } = draft;
  return {
    stops,
    days,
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
    ...fitDays(draft, stops, index),
    // A hotel in the old city makes no sense in the new one
    options: cityChanged
      ? draft.options.map((option) => ({
          ...option,
          stays: option.stays.map((lines, i) => (i === index ? emptyStays(stops[index], draft) : lines)),
        }))
      : draft.options,
  };
}

export function addStop(draft: QuoteDraft): QuoteDraft {
  const stop = { cityId: "", nights: 1 };
  return {
    ...draft,
    ...fitDays(draft, [...draft.stops, stop], draft.stops.length - 1),
    options: draft.options.map((option) => ({ ...option, stays: [...option.stays, emptyStays(stop, draft)] })),
  };
}

// Two nights in Puri in one hotel become one night here and one night there
export function splitStop(draft: QuoteDraft, index: number): QuoteDraft {
  const { cityId, nights } = draft.stops[index];
  return {
    ...draft,
    stops: draft.stops.toSpliced(index, 1, { cityId, nights: nights - 1 }, { cityId, nights: 1 }),
    options: draft.options.map((option) => ({
      ...option,
      stays: option.stays.toSpliced(index + 1, 0, emptyStays(draft.stops[index], draft)),
    })),
  };
}

// Is this the second hotel in the same city?
export const isSameCity = (stops: StopDraft[], index: number) =>
  index > 0 && Boolean(stops[index].cityId) && stops[index].cityId === stops[index - 1].cityId;

export function removeStop(draft: QuoteDraft, index: number): QuoteDraft {
  // They stay in the same city, so its nights go back to the other hotel there
  const other = isSameCity(draft.stops, index)
    ? index - 1
    : isSameCity([...draft.stops, { cityId: "", nights: 0 }], index + 1)
      ? index + 1
      : -1;
  const stops = draft.stops
    .map((stop, i) => (i === other ? { ...stop, nights: stop.nights + draft.stops[index].nights } : stop))
    .filter((_, i) => i !== index);
  return {
    ...draft,
    ...fitDays(draft, stops, index),
    options: draft.options.map((option) => ({ ...option, stays: option.stays.filter((_, i) => i !== index) })),
  };
}

// New travellers need other rooms. A group with more kinds of rooms was made by hand, so that one stays.
export function changeTravellers(draft: QuoteDraft, travellers: Travellers): QuoteDraft {
  return {
    ...draft,
    ...travellers,
    options: draft.options.map((option) => ({
      ...option,
      stays: option.stays.map((lines) =>
        lines.length === 1 ? [{ ...lines[0], ...fitRooms(lines, 0, lines[0].sleeps, travellers) }] : lines,
      ),
    })),
  };
}

export function changeRefresh(draft: QuoteDraft, refresh: QuoteDraft["refresh"]): QuoteDraft {
  const cityChanged = refresh?.cityId !== draft.refresh?.cityId;
  return {
    ...draft,
    refresh,
    options: cityChanged ? draft.options.map((option) => ({ ...option, refresh: emptyStay({ rooms: 1, extraBeds: 0 }) })) : draft.options,
  };
}

const staysAreReady = (stays: StayDraft[]) => stays.every((stay) => stay.hotelId && stay.roomType && stay.mealPlan);

export type Todo = { id: string; text: string }; // the id is also the id of the part of the page

// Everything that is still missing, from the top of the page to the bottom
export function findTodos(draft: QuoteDraft): Todo[] {
  const todos: Todo[] = [];
  const add = (id: string, text: string) => todos.push({ id, text });

  if (!draft.title.trim()) add("title", "Give the trip a name");
  if (!draft.startDate) add("start", "Choose the start date");
  draft.stops.forEach(
    (stop, i) => stop.cityId === "" && add(`city-${i}`, draft.stops.length > 1 ? `Choose city ${i + 1}` : "Choose the city"),
  );
  if (draft.stops.every((stop) => stop.cityId === null)) add("cities", "Add a city with a hotel");
  if (draft.refresh && !draft.refresh.cityId) add("arrive", "Choose the city where they freshen up");
  if (!draft.validUntil) add("more", "Choose until when the price is good");
  draft.days.forEach((day, i) => !day.title.trim() && add(`day-${i}`, `Choose a plan for day ${i + 1}`));
  draft.options.forEach((option, i) => {
    const which = draft.options.length > 1 ? ` for choice ${i + 1}` : "";
    if (!option.name.trim()) add(`hotels-${i}`, `Give hotel choice ${i + 1} a name`);
    const stays = [...(draft.refresh ? [option.refresh] : []), ...option.stays.flat()];
    if (stays.some((stay) => !stay.hotelId)) add(`hotels-${i}`, `Choose the hotel${which}`);
    else if (!staysAreReady(stays)) add(`hotels-${i}`, `Choose the room${which}`);
    else if (stays.some((stay) => stay.extraBeds > stay.rooms * 2)) add(`hotels-${i}`, "Add a room, or take away an extra bed");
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
    arrivalTime: draft.arrivalTime || null,
    departure: orNull(draft.departure),
    departureTime: draft.departureTime || null,
    days: draft.days.map((day) => ({
      title: day.title,
      description: orNull(day.description),
      steps: day.steps.filter((step) => step.text.trim()).map((step) => ({ ...step, time: step.time || null })),
    })),
    options: draft.options.map((option) => ({
      name: option.name,
      stays: option.stays.map((lines) => lines.map(toStay)),
      refresh: draft.refresh ? { ...toStay(option.refresh), rooms: draft.refresh.rooms } : null,
      roundTo: option.roundTo,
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
