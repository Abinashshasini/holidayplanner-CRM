export type Role = "admin" | "sales";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl: string | null;
};

export type User = SessionUser & { address: string | null; isActive: boolean };

export type City = { id: string; name: string };

export type Place = { id: string; name: string; cityId: string; city: string };

export type DayTemplate = {
  id: string;
  title: string;
  description: string | null;
  places: { id: string; name: string; city: string }[];
};

export type Hotel = {
  id: string;
  cityId: string;
  city: string;
  name: string;
  address: string | null;
  mapsUrl: string | null;
  phone: string | null;
  stars: number | null;
  margin?: number; // the API sends it only to an admin
  offersRefresh: boolean;
  isActive: boolean;
};

export const mealPlans = {
  EP: "Room only",
  CP: "Breakfast",
  MAP: "Breakfast and one main meal",
  AP: "All meals",
} as const;
export type MealPlan = keyof typeof mealPlans;

export type HotelRate = {
  id: string;
  roomType: string;
  mealPlan: MealPlan;
  startDate: string;
  endDate: string;
  b2bPrice: number;
  extraBedPrice: number;
};

export type Vehicle = {
  id: string;
  name: string;
  seats: number;
  kmPerDay: number;
  pricePerDay?: number; // the API sends it only to an admin
  isActive: boolean;
};

// Printed on every quote. In the lists, each line is one bullet.
export type QuoteDocument = {
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWebsite: string;
  gstin: string;
  inclusions: string;
  exclusions: string;
  travelNotes: string;
  cancellationPolicy: string;
  paymentDetails: string;
  // Quotes made before 30 December 2026 do not have these
  contactNumbers?: string;
  upiId?: string;
  advancePercent?: number;
};

export type Settings = QuoteDocument & {
  marginPercent: number;
  gstPercent: number;
  maxDiscountPercent: number;
  quoteValidDays: number;
};

export const statuses = {
  new: "New",
  contacted: "Talking",
  quoted: "Quote sent",
  won: "Booked",
  lost: "Not booked",
} as const;
export type Status = keyof typeof statuses;

export const sources = {
  meta_ad: "Facebook or Instagram ad",
  website: "Website",
  whatsapp: "WhatsApp",
  referral: "A friend told them",
  other: "Other",
} as const;
export type Source = keyof typeof sources;

export type EnquiryDetails = {
  id: string;
  customerId: string;
  assignedTo: string | null;
  assignedToName: string | null;
  status: Status;
  source: Source;
  fromCity: string | null;
  destination: string | null;
  startDate: string | null;
  nights: number | null;
  adults: number;
  childrenAges: number[];
  hotelStars: number | null;
  budget: number | null;
  note: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
};

export type Enquiry = EnquiryDetails & { customerName: string; customerPhone: string };

export type Customer = { id: string; name: string; phone: string; email: string | null; createdAt: string };

export type CustomerWithEnquiries = Customer & { enquiries: EnquiryDetails[] };

export type Page<T> = { items: T[]; page: number; limit: number; total: number };

export const quoteStatuses = {
  draft: "Not sent yet",
  sent: "Waiting for answer",
  accepted: "Booked",
  rejected: "Customer said no",
} as const;
export type QuoteStatus = keyof typeof quoteStatuses;

export type QuoteStay = {
  hotelId: string;
  hotel: string;
  stars: number | null;
  roomType: string;
  mealPlan: MealPlan;
  similar: string[];
};

export type QuoteOption = {
  name: string;
  description: string | null;
  stays: QuoteStay[]; // one for each stop, in the same order
  refresh: QuoteStay | null;
  price: { price: number; discount: number; gst: number; total: number };
  // The API sends this only to an admin
  costs?: {
    hotelCost: number;
    hotelMargin: number;
    vehicleCost: number;
    percentMargin: number;
    profit: number;
  };
};

export type OptionPreview = { option: QuoteOption; maxDiscount: number; error?: undefined } | { error: string };

export type Quote = {
  id: string;
  number: number;
  version: number;
  status: QuoteStatus;
  versions: { id: string; version: number; status: QuoteStatus }[];
  enquiryId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  salesName: string;
  salesPhone: string;
  createdByName: string;
  title: string;
  message: string | null;
  startDate: string;
  nights: number;
  adults: number;
  childrenAges: number[];
  rooms: number;
  extraBeds: number;
  arrival: string | null;
  departure: string | null;
  stops: { cityId: string; city: string; nights: number }[];
  refresh: { cityId: string; city: string; rooms: number } | null;
  days: { date: string; title: string; description: string | null; places: string[] }[];
  vehicle: { vehicleId: string; name: string; seats: number; kmPerDay: number; count: number; days: number } | null;
  options: QuoteOption[];
  document: QuoteDocument;
  gstPercent: number;
  validUntil: string;
  acceptedOption: number | null;
  sentAt: string | null;
  createdAt: string;
};

export type QuoteRow = Pick<
  Quote,
  | "id"
  | "number"
  | "version"
  | "status"
  | "title"
  | "customerName"
  | "customerPhone"
  | "startDate"
  | "nights"
  | "stops"
  | "validUntil"
  | "acceptedOption"
  | "createdByName"
  | "createdAt"
> & { options: { name: string; total: number }[] };

export type Dashboard = {
  leads: { thisMonth: number; lastMonth: number };
  byStatus: { status: Status; count: number }[];
  bySource: { source: Source; count: number }[]; // last 30 days
  perDay: { date: string; count: number }[]; // last 30 days, oldest first
  followUps: {
    total: number;
    items: {
      id: string;
      customerId: string;
      customerName: string;
      customerPhone: string;
      destination: string | null;
      status: Status;
      nextFollowUpAt: string;
    }[];
  };
  quotes: { waiting: number; drafts: number; wonCount: number; wonValue: number };
  trips: Pick<Quote, "id" | "title" | "customerName" | "startDate" | "nights" | "stops">[];
  setup: { hotelRates: boolean; vehicles: boolean; dayTemplates: boolean; paymentDetails: boolean };
};
