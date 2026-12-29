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
  pricePerDay?: number; // the API sends it only to an admin
  isActive: boolean;
};

export type Settings = { marginPercent: number; gstPercent: number };

export const statuses = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
} as const;
export type Status = keyof typeof statuses;

export const sources = {
  meta_ad: "Meta ad",
  website: "Website",
  whatsapp: "WhatsApp",
  referral: "Referral",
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
