import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "../../db";
import { cities, hotelRates, hotels, places, vehicles } from "../../db/schema";
import { AppError } from "../../shared/errors";
import { getSettings } from "../settings/settings.service";
import {
  addDays,
  calculatePrice,
  findRate,
  listNights,
  maxDiscountFor,
  type PricedStay,
  type Rate,
} from "./quotes.pricing";
import type { QuoteDocument, QuoteOption, QuoteStay } from "./quotes.types";
import type { QuoteInput } from "./quotes.validation";

type OptionInput = QuoteInput["options"][number];
type StayInput = OptionInput["stays"][number][number];

const quoteError = (message: string) => new AppError(400, "QUOTE_ERROR", message);

const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

const readableDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export const countNights = (input: QuoteInput) =>
  input.stops.reduce((total, stop) => total + stop.nights, 0);

// One query per table, however many options there are
async function loadData(input: QuoteInput) {
  const hotelIds = input.options.flatMap((option) =>
    [...option.stays.flat(), ...(option.refresh ? [option.refresh] : [])].map((stay) => stay.hotelId),
  );
  const cityIds = input.stops.map((stop) => stop.cityId).filter((id) => id !== null);
  const placeNames = input.days.flatMap((day) =>
    day.steps.filter((step) => step.kind === "place").map((step) => step.text.toLowerCase()),
  );
  if (input.refresh) cityIds.push(input.refresh.cityId);
  const lastNight = addDays(input.startDate, countNights(input) - 1);

  const [settings, cityRows, hotelRows, rateRows, vehicleRows, placeRows] = await Promise.all([
    getSettings(),
    db.select().from(cities).where(inArray(cities.id, cityIds)),
    db.select().from(hotels).where(inArray(hotels.id, hotelIds)),
    db
      .select()
      .from(hotelRates)
      .where(
        and(
          inArray(hotelRates.hotelId, hotelIds),
          lte(hotelRates.startDate, lastNight),
          gte(hotelRates.endDate, input.startDate),
        ),
      ),
    input.vehicle
      ? db.select().from(vehicles).where(eq(vehicles.id, input.vehicle.vehicleId))
      : Promise.resolve([]),
    placeNames.length > 0
      ? db
          .select({ name: places.name, about: places.about })
          .from(places)
          .where(inArray(sql`lower(${places.name})`, placeNames))
      : Promise.resolve([]),
  ]);

  const ratesByHotel = new Map<string, Rate[]>();
  for (const rate of rateRows) {
    ratesByHotel.set(rate.hotelId, [...(ratesByHotel.get(rate.hotelId) ?? []), rate]);
  }
  return {
    settings,
    cities: new Map(cityRows.map((city) => [city.id, city.name])),
    hotels: new Map(hotelRows.map((hotel) => [hotel.id, hotel])),
    ratesByHotel,
    vehicle: vehicleRows[0],
    // A place that sales typed by hand is not in the list, so it has no text
    about: new Map(placeRows.map((place) => [place.name.toLowerCase(), place.about])),
  };
}

type Data = Awaited<ReturnType<typeof loadData>>;

// Checks one kind of room in one hotel, and finds its price for every night
function buildStay(
  data: Data,
  stay: StayInput,
  cityId: string,
  nights: string[],
): { stay: QuoteStay; priced: PricedStay } {
  const hotel = data.hotels.get(stay.hotelId.toLowerCase());
  if (!hotel) throw quoteError("One of the hotels does not exist");
  if (!hotel.isActive) throw quoteError(`${hotel.name} is switched off`);
  if (hotel.cityId !== cityId.toLowerCase()) {
    throw quoteError(`${hotel.name} is not in ${data.cities.get(cityId.toLowerCase())}`);
  }

  const rates = data.ratesByHotel.get(hotel.id) ?? [];
  const priced = nights.map((night) => {
    const rate = findRate(rates, stay.roomType, stay.mealPlan, night);
    if (!rate) {
      throw quoteError(
        `${hotel.name} has no ${stay.roomType} ${stay.mealPlan} rate for ${readableDate(night)}`,
      );
    }
    return rate;
  });

  return {
    stay: {
      hotelId: hotel.id,
      hotel: hotel.name,
      stars: hotel.stars,
      roomType: priced[0].roomType,
      sleeps: priced[0].sleeps,
      mealPlan: stay.mealPlan,
      rooms: stay.rooms,
      extraBeds: stay.extraBeds,
      similar: stay.similar,
    },
    priced: { nights: priced, hotelMargin: hotel.margin, rooms: stay.rooms, extraBeds: stay.extraBeds },
  };
}

function buildOption(data: Data, input: QuoteInput, option: OptionInput): QuoteOption {
  const priced: PricedStay[] = [];
  let checkIn = input.startDate;

  const stays = input.stops.map((stop, i) => {
    const nights = listNights(checkIn, stop.nights);
    checkIn = addDays(checkIn, stop.nights); // the next hotel starts when this one ends
    const { cityId } = stop;
    if (cityId === null) return []; // on the train
    const built = option.stays[i].map((line) => buildStay(data, line, cityId, nights));
    priced.push(...built.map((line) => line.priced));
    return built.map((line) => line.stay);
  });

  let refresh: QuoteStay | null = null;
  if (input.refresh && option.refresh) {
    const hotel = data.hotels.get(option.refresh.hotelId.toLowerCase());
    if (hotel && !hotel.offersRefresh) throw quoteError(`${hotel.name} does not offer refreshment rooms`);
    // Charged as one night at the arrival day's rate
    const line = { ...option.refresh, rooms: input.refresh.rooms, extraBeds: 0 };
    const built = buildStay(data, line, input.refresh.cityId, [input.startDate]);
    priced.push(built.priced);
    refresh = built.stay;
  }

  let result;
  try {
    result = calculatePrice({
      stays: priced,
      vehicle: input.vehicle && { ...input.vehicle, pricePerDay: data.vehicle.pricePerDay },
      marginPercent: data.settings.marginPercent,
      gstPercent: data.settings.gstPercent,
      roundTo: option.roundTo,
      discount: option.discount,
    });
  } catch (err) {
    if (err instanceof RangeError) throw quoteError(err.message);
    throw err;
  }
  return { name: option.name, description: option.description, stays, refresh, ...result };
}

async function prepare(input: QuoteInput) {
  const data = await loadData(input);
  for (const { cityId } of [...input.stops, ...(input.refresh ? [input.refresh] : [])]) {
    if (cityId !== null && !data.cities.has(cityId.toLowerCase())) throw quoteError("One of the cities does not exist");
  }
  if (input.vehicle) {
    if (!data.vehicle) throw quoteError("The vehicle does not exist");
    if (!data.vehicle.isActive) throw quoteError(`${data.vehicle.name} is switched off`);
  }
  return data;
}

// What sales added by rounding up they may give back. On top of that comes their normal limit,
// so rounding never changes the lowest price they can reach.
const discountLimit = ({ price }: QuoteOption, percent: number) =>
  price.quoted - price.calculated + maxDiscountFor(price.calculated, percent);

export type OptionPreview =
  | { option: QuoteOption; maxDiscount: number; error?: undefined }
  | { error: string };

// For the price step. One broken option must not hide the price of the others.
export async function previewOptions(input: QuoteInput): Promise<OptionPreview[]> {
  const data = await prepare(input);
  return input.options.map((optionInput) => {
    try {
      const option = buildOption(data, input, optionInput);
      return { option, maxDiscount: discountLimit(option, data.settings.maxDiscountPercent) };
    } catch (err) {
      if (err instanceof AppError) return { error: err.message };
      throw err;
    }
  });
}

// Turns the choices into the full quote, with its own copy of every name and price
export async function buildQuote(input: QuoteInput, limitDiscount: boolean) {
  const data = await prepare(input);
  const { settings } = data;

  const options = input.options.map((optionInput) => {
    const option = buildOption(data, input, optionInput);
    const { calculated } = option.price;
    const { roundTo } = optionInput;
    if (roundTo !== null && roundTo < calculated) {
      // The trip changed after the price was rounded
      throw quoteError(`${option.name}: the price is ${rupees(calculated)} now. Round it up again.`);
    }
    if (roundTo !== null && roundTo > calculated * 2) {
      throw quoteError(`${option.name}: ${rupees(roundTo)} is more than double the price. Check the zeros.`);
    }
    const limit = discountLimit(option, settings.maxDiscountPercent);
    if (limitDiscount && option.price.discount > limit) {
      throw quoteError(
        `${option.name}: you can give up to ${rupees(limit)} discount. Ask an admin for more.`,
      );
    }
    return option;
  });

  const document: QuoteDocument = {
    companyAddress: settings.companyAddress,
    companyPhone: settings.companyPhone,
    companyEmail: settings.companyEmail,
    companyWebsite: settings.companyWebsite,
    gstin: settings.gstin,
    inclusions: settings.inclusions,
    exclusions: settings.exclusions,
    travelNotes: settings.travelNotes,
    cancellationPolicy: settings.cancellationPolicy,
    paymentDetails: settings.paymentDetails,
    contactNumbers: settings.contactNumbers,
    upiId: settings.upiId,
    advancePercent: settings.advancePercent,
  };
  const cityName = (id: string) => data.cities.get(id.toLowerCase())!;

  // A second visit to the same place does not need the whole text again
  const told = new Set<string>();
  const aboutOnce = (name: string) => {
    if (told.has(name)) return null;
    told.add(name);
    return data.about.get(name) ?? null;
  };

  return {
    title: input.title,
    message: input.message,
    startDate: input.startDate,
    validUntil: input.validUntil,
    nights: countNights(input),
    adults: input.adults,
    childrenAges: input.childrenAges,
    arrival: input.arrival,
    arrivalTime: input.arrivalTime,
    departure: input.departure,
    departureTime: input.departureTime,
    stops: input.stops.map((stop) => ({ ...stop, city: stop.cityId === null ? "Night train" : cityName(stop.cityId) })),
    refresh: input.refresh && { ...input.refresh, city: cityName(input.refresh.cityId) },
    days: input.days.map((day, i) => ({
      date: addDays(input.startDate, i),
      title: day.title,
      description: day.description,
      steps: day.steps.map((step) => ({
        ...step,
        about: step.kind === "place" ? aboutOnce(step.text.toLowerCase()) : null,
      })),
    })),
    vehicle: input.vehicle && {
      ...input.vehicle,
      name: data.vehicle.name,
      seats: data.vehicle.seats,
      kmPerDay: data.vehicle.kmPerDay,
      pricePerDay: data.vehicle.pricePerDay,
    },
    options,
    document,
    marginPercent: settings.marginPercent,
    gstPercent: settings.gstPercent,
  };
}
