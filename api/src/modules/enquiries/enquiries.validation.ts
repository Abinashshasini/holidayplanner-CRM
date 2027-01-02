import { z } from "zod";
import { enquirySources, enquiryStatuses } from "../../db/schema";
import { pageSchema } from "../../shared/pagination";
import { hasAtLeastOneField, NO_FIELDS_MESSAGE } from "../../shared/validation";
import { customerSchema } from "../customers/customers.validation";

const statusSchema = z.enum(enquiryStatuses, `Status must be one of: ${enquiryStatuses.join(", ")}`);
const sourceSchema = z.enum(enquirySources, `Source must be one of: ${enquirySources.join(", ")}`);

// For columns that can be empty: send null to clear the value
const optionalText = (label: string, max: number) =>
  z
    .string(`${label} must be text`)
    .trim()
    .max(max, `${label} is too long`)
    .nullable()
    .optional();

const positiveNumber = (label: string) =>
  z.int32(`${label} must be a whole number`).positive(`${label} must be more than 0`);

const enquiryFields = z.object({
  source: sourceSchema,
  assignedTo: z.uuid("Invalid user id").nullable().optional(),
  fromCity: optionalText("From city", 100),
  destination: optionalText("Destination", 200),
  startDate: z.iso.date("Start date must be a date like 2026-12-21").nullable().optional(),
  nights: positiveNumber("Nights").nullable().optional(),
  // Not nullable: the database fills these in when they are not sent
  adults: positiveNumber("Adults").optional(),
  childrenAges: z
    .array(
      z
        .int("Children's ages must be whole numbers")
        .min(0, "Children's ages must be from 0 to 17")
        .max(17, "Children's ages must be from 0 to 17"),
      "childrenAges must be a list of ages",
    )
    .optional(),
  hotelStars: z
    .int("Hotel stars must be a whole number")
    .min(1, "Hotel stars must be from 1 to 5")
    .max(5, "Hotel stars must be from 1 to 5")
    .nullable()
    .optional(),
  budget: positiveNumber("Budget").nullable().optional(),
  note: optionalText("Note", 2000),
  // The offset is required, or 11 AM in India would be saved as 11 AM UTC
  nextFollowUpAt: z.iso
    .datetime({ offset: true, error: "Follow-up must be a time like 2026-12-20T11:00:00+05:30" })
    .transform((value) => new Date(value))
    .nullable()
    .optional(),
});

export const createEnquirySchema = enquiryFields.extend({ customer: customerSchema });

// The customer is left out on purpose: PATCH cannot change it
export const updateEnquirySchema = enquiryFields
  .extend({ status: statusSchema })
  .partial()
  .refine(hasAtLeastOneField, NO_FIELDS_MESSAGE);

// GET /api/enquiries?search=balraj&status=new&source=website&assignedTo=uuid&followUp=due&page=1&limit=20
export const listEnquiriesQuerySchema = pageSchema.extend({
  status: statusSchema.optional(),
  source: sourceSchema.optional(),
  // "nobody" finds the leads an admin still has to give out
  assignedTo: z.union([z.uuid(), z.literal("nobody")], "assignedTo must be a user id or nobody").optional(),
  followUp: z.enum(["due"], "followUp must be due").optional(),
  search: z.string("Search must be text").trim().max(100, "Search is too long").optional(),
});

// POST /api/enquiries/assign gives one or many leads to a person. null takes them back.
export const assignEnquiriesSchema = z.object({
  ids: z
    .array(z.uuid("Invalid enquiry id"), "ids must be a list")
    .min(1, "Choose at least one enquiry")
    .max(100, "Choose 100 enquiries or less"),
  assignedTo: z.uuid("Invalid user id").nullable(),
});

export type AssignEnquiriesInput = z.infer<typeof assignEnquiriesSchema>;
export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryInput = z.infer<typeof updateEnquirySchema>;
export type ListEnquiriesQuery = z.infer<typeof listEnquiriesQuerySchema>;
