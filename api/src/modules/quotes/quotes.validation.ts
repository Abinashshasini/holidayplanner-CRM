import { z } from "zod";
import { quoteStatuses } from "../../db/schema";
import { pageSchema } from "../../shared/pagination";
import { requiredText } from "../../shared/validation";
import { stepKinds } from "./quotes.types";

const optionalText = (label: string, max: number) =>
  z
    .string(`${label} must be text`)
    .trim()
    .max(max, `${label} is too long`)
    .nullable()
    .default(null);

const count = (label: string, min: number, max: number) =>
  z
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be ${min} or more`)
    .max(max, `${label} must be ${max} or less`);

const staySchema = z.object({
  hotelId: z.uuid("Choose a hotel"),
  roomType: requiredText("Room type", 50),
  mealPlan: z.enum(["EP", "CP", "MAP", "AP"], "Choose a meal plan"),
  similar: z.array(requiredText("Similar hotel")).max(5, "Add at most 5 similar hotels").default([]),
  rooms: count("Rooms", 1, 50),
  extraBeds: count("Extra beds", 0, 100).default(0),
});

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "A time must look like 14:00")
  .nullable()
  .default(null);

const daySchema = z.object({
  title: requiredText("Day title", 200),
  description: optionalText("Day description", 2000),
  steps: z
    .array(
      z.object({
        kind: z.enum(stepKinds, "Unknown kind of step"),
        time,
        text: requiredText("Step", 300),
      }),
    )
    .max(40, "Add at most 40 steps to a day")
    .default([]),
});

const optionSchema = z.object({
  name: requiredText("Option name", 80),
  description: optionalText("Option description", 200),
  stays: z.array(z.array(staySchema).max(8, "Add at most 8 kinds of rooms to a city")),
  refresh: staySchema.nullable().default(null),
  // The price with GST that sales want to tell the customer. Null means no rounding.
  roundTo: z.int32("The rounded price must be whole rupees").min(1).nullable().default(null),
  discount: z.int32("Discount must be a whole number of rupees").min(0, "Discount cannot be negative"),
});

// Only ids and choices come from the browser. Names and prices are read from the
// database, so nobody can send their own price.
export const quoteInputSchema = z
  .object({
    enquiryId: z.uuid("Invalid enquiry id"),
    title: requiredText("Title", 150),
    message: optionalText("Message", 1500),
    startDate: z.iso.date("Start date must be a date like 2026-12-21"),
    validUntil: z.iso.date("Valid until must be a date like 2026-12-21"),
    adults: count("Adults", 1, 100),
    childrenAges: z
      .array(
        z
          .int("Children's ages must be whole numbers")
          .min(0, "Children's ages must be from 0 to 17")
          .max(17, "Children's ages must be from 0 to 17"),
      )
      .max(50, "Too many children")
      .default([]),
    arrival: optionalText("Arrival", 200),
    arrivalTime: time,
    departure: optionalText("Departure", 200),
    departureTime: time,
    stops: z
      // No city means a night on the train
      .array(z.object({ cityId: z.uuid("Choose a city").nullable(), nights: count("Nights", 1, 30) }))
      .min(1, "Add at least one stop")
      .max(10, "Add at most 10 stops"),
    refresh: z
      .object({ cityId: z.uuid("Choose a city"), rooms: count("Refreshment rooms", 1, 50) })
      .nullable()
      .default(null),
    days: z.array(daySchema),
    vehicle: z
      .object({
        vehicleId: z.uuid("Choose a vehicle"),
        count: count("Number of vehicles", 1, 20),
        days: count("Vehicle days", 1, 60),
      })
      .nullable()
      .default(null),
    options: z.array(optionSchema).min(1, "Add at least one option").max(4, "Add at most 4 options"),
  })
  .superRefine((quote, ctx) => {
    const problem = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    const nights = quote.stops.reduce((total, stop) => total + stop.nights, 0);
    if (quote.days.length !== nights + 1) {
      problem(["days"], `A trip of ${nights} nights needs ${nights + 1} days`);
    }
    if (quote.vehicle && quote.vehicle.days > nights + 1) {
      problem(["vehicle", "days"], `The trip has only ${nights + 1} days`);
    }
    if (quote.stops.every((stop) => stop.cityId === null)) {
      problem(["stops"], "Add at least one city with a hotel");
    }
    quote.options.forEach((option, i) => {
      if (option.stays.length !== quote.stops.length) {
        problem(["options", i, "stays"], `${option.name}: choose a hotel for each city`);
      }
      option.stays.forEach((lines, n) => {
        const needsHotel = quote.stops[n]?.cityId != null;
        if (needsHotel && lines.length === 0) {
          problem(["options", i, "stays", n], `${option.name}: choose a hotel for each city`);
        }
        if (!needsHotel && lines.length > 0) {
          problem(["options", i, "stays", n], `${option.name}: a night on the train has no hotel`);
        }
        if (lines.some((line) => line.extraBeds > line.rooms * 2)) {
          problem(["options", i, "stays", n], `${option.name}: that is more than 2 extra beds in a room`);
        }
      });
      if ((option.refresh !== null) !== (quote.refresh !== null)) {
        problem(["options", i, "refresh"], `${option.name}: choose the refreshment hotel`);
      }
    });
  });

export const quoteStatusSchema = z
  .object({
    status: z.enum(["sent", "accepted", "rejected"], "Status must be sent, accepted or rejected"),
    acceptedOption: z.int().min(0).optional(),
  })
  .refine((data) => data.status !== "accepted" || data.acceptedOption !== undefined, {
    message: "Choose which option the customer accepted",
    path: ["acceptedOption"],
  });

// GET /api/quotes?status=sent&customerId=uuid&search=das&page=1&limit=20
export const listQuotesQuerySchema = pageSchema.extend({
  status: z.enum(quoteStatuses, `Status must be one of: ${quoteStatuses.join(", ")}`).optional(),
  customerId: z.uuid("Invalid customer id").optional(),
  enquiryId: z.uuid("Invalid enquiry id").optional(),
  assignedTo: z.uuid("Invalid user id").optional(), // whose customers
  search: z.string("Search must be text").trim().max(100, "Search is too long").optional(),
});

// GET /api/quotes/rooms?hotelId=uuid&startDate=2026-12-21&nights=2
export const roomsQuerySchema = z.object({
  hotelId: z.uuid("Invalid hotel id"),
  startDate: z.iso.date("Start date must be a date like 2026-12-21"),
  nights: z.coerce.number().int().min(1).max(30),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;
export type QuoteStatusInput = z.infer<typeof quoteStatusSchema>;
export type ListQuotesQuery = z.infer<typeof listQuotesQuerySchema>;
export type RoomsQuery = z.infer<typeof roomsQuerySchema>;
