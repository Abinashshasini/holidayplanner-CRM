import { z } from "zod";
import { paymentMethods } from "../../db/schema";
import { pageSchema } from "../../shared/pagination";
import { phoneSchema } from "../../shared/phone";
import { requiredText } from "../../shared/validation";

const optionalText = (label: string, max: number) =>
  z
    .string(`${label} must be text`)
    .trim()
    .max(max, `${label} is too long`)
    .nullable()
    .transform((text) => text || null); // an empty box means "we do not know it"

// GET /api/bookings?show=upcoming&search=das&page=1
export const listBookingsQuerySchema = pageSchema.extend({
  show: z.enum(["upcoming", "past", "cancelled"], "Show must be upcoming, past or cancelled").default("upcoming"),
  assignedTo: z.uuid("Invalid user id").optional(), // whose customers
  search: z.string("Search must be text").trim().max(100, "Search is too long").optional(),
});

export const openBookingSchema = z.object({ quoteId: z.uuid("Invalid quote id") });

export const updateBookingSchema = z.object({ guestName: requiredText("Guest name") });

export const paymentSchema = z.object({
  amount: z.int32("The amount must be whole rupees").min(1, "Write how much they paid"),
  method: z.enum(paymentMethods, "Choose how they paid"),
  paidOn: z.iso.date("Choose the day they paid"),
  reference: optionalText("Payment number", 100),
});

export const staySchema = z.object({
  hotelId: z.uuid("Choose a hotel"),
  roomLines: z
    .array(
      z.object({
        roomType: requiredText("Room type", 50),
        sleeps: z.int().min(1).max(12),
        mealPlan: z.enum(["EP", "CP", "MAP", "AP"], "Choose the meals"),
        rooms: z.int("Rooms must be a whole number").min(1, "At least 1 room").max(50, "At most 50 rooms"),
        extraBeds: z.int("Extra beds must be a whole number").min(0).max(100, "Too many extra beds"),
      }),
    )
    .min(1, "Write at least one kind of room")
    .max(8, "Write at most 8 kinds of rooms"),
  address: optionalText("Hotel address", 300),
  phone: optionalText("Hotel phone", 50),
  hotelReference: optionalText("The hotel's booking number", 100),
  isConfirmed: z.boolean("Say if the hotel said yes"),
});

export const driverSchema = z.object({
  name: requiredText("Driver name"),
  phone: phoneSchema,
  vehicle: requiredText("Car"),
});

export const sentSchema = z.discriminatedUnion("paper", [
  z.object({ paper: z.literal("confirmation") }),
  z.object({ paper: z.literal("voucher"), stayId: z.uuid("Invalid stay id") }),
  z.object({ paper: z.literal("driver"), driverId: z.uuid("Invalid driver id") }),
]);

export const stayParamsSchema = z.object({ id: z.uuid("Invalid id"), stayId: z.uuid("Invalid stay id") });
export const driverParamsSchema = z.object({ id: z.uuid("Invalid id"), driverId: z.uuid("Invalid driver id") });
export const paymentParamsSchema = z.object({ id: z.uuid("Invalid id"), paymentId: z.uuid("Invalid payment id") });

export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type StayInput = z.infer<typeof staySchema>;
export type DriverInput = z.infer<typeof driverSchema>;
export type SentInput = z.infer<typeof sentSchema>;
