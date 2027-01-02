import { z } from "zod";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE } from "../../shared/validation";

// Matches the numeric(5, 2) column: 0 to 100, at most 2 decimals
const percent = (label: string) =>
  z
    .number(`${label} must be a number`)
    .min(0, `${label} must be 0 or more`)
    .max(100, `${label} must be 100 or less`)
    .multipleOf(0.01, `${label} can have at most 2 decimals`);

// An empty text is fine: that part is then left out of the quote
const documentText = (label: string, max = 4000) =>
  z.string(`${label} must be text`).trim().max(max, `${label} is too long`);

// There is no create schema: the only row is made by the migration
export const updateSettingsSchema = z
  .object({
    marginPercent: percent("Margin percent"),
    gstPercent: percent("GST percent"),
    maxDiscountPercent: percent("Biggest discount"),
    quoteValidDays: z
      .int("Quote validity must be a whole number of days")
      .min(1, "Quote validity must be from 1 to 90 days")
      .max(90, "Quote validity must be from 1 to 90 days"),
    companyAddress: documentText("Address", 300),
    companyPhone: documentText("Phone", 100),
    companyEmail: documentText("Email", 100),
    companyWebsite: documentText("Website", 100),
    gstin: documentText("GSTIN", 20),
    inclusions: documentText("Included"),
    exclusions: documentText("Not included"),
    travelNotes: documentText("Good to know"),
    cancellationPolicy: documentText("Cancellation policy"),
    paymentDetails: documentText("Payment details"),
    contactNumbers: documentText("Other phone numbers", 1000),
    // A wrong UPI ID sends money to a stranger, so at least its shape must be right
    upiId: documentText("UPI ID", 100).regex(
      /^([\w.-]+@[\w.-]+)?$/,
      "UPI ID must look like name@bank",
    ),
    advancePercent: z
      .int("Payment to confirm must be a whole number")
      .min(0, "Payment to confirm must be from 0 to 100")
      .max(100, "Payment to confirm must be from 0 to 100"),
    bookingNotes: documentText("Notes on the booking confirmation"),
    voucherNotes: documentText("Notes on the hotel voucher"),
    nextBookingNumber: z
      .int("Next booking number must be a whole number")
      .min(1, "Next booking number must be 1 or more")
      .max(999_999, "Next booking number is too big"),
  })
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
