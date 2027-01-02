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

export type Place = { id: string; name: string; about: string | null; cityId: string; city: string };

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
  hasRates: boolean; // has a room price for today or later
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
  sleeps: number;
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
  nextBookingNumber: number;
  bookingNotes: string;
  voucherNotes: string;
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
  assignedAt: string | null; // when an admin gave it to this person
  openedAt: string | null; // when this person first opened it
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

export type Enquiry = EnquiryDetails & {
  customerName: string;
  customerPhone: string;
  assignedToIsActive: boolean | null; // null when nobody has it
};

// Someone who can get an enquiry, and how much work they have now
export type Person = { id: string; name: string; role: "admin" | "sales"; openLeads: number };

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

// "4 triple rooms with breakfast"
export type RoomLine = {
  roomType: string;
  sleeps: number;
  mealPlan: MealPlan;
  rooms: number;
  extraBeds: number;
};

export type QuoteStay = RoomLine & {
  hotelId: string;
  hotel: string;
  stars: number | null;
  similar: string[];
};

export type QuoteStop = { cityId: string | null; city: string; nights: number }; // null = a night on the train

export type StepKind = "pickup" | "breakfast" | "freshen" | "checkout" | "place" | "note" | "checkin" | "drop" | "night";

export type QuoteStep = {
  kind: StepKind;
  time: string | null; // "17:00"
  text: string;
  about: string | null; // one line about a place
};

// A trip without a customer, dates, hotels and prices
export type PackagePlan = {
  arrival: string | null;
  departure: string | null;
  stops: QuoteStop[];
  days: { title: string; description: string | null; steps: QuoteStep[] }[];
};

export type TripPackage = { id: string; title: string; plan: PackagePlan };

export type QuoteOption = {
  name: string;
  description: string | null;
  stays: QuoteStay[][]; // for each stop: its hotels and rooms. Empty for a night on the train.
  refresh: QuoteStay | null;
  price: {
    // Quotes made before 31 December 2026 have "price" (before GST) in place of these two
    calculated?: number; // what everything comes to, with GST
    quoted?: number; // the price we tell: the same, or rounded up
    price?: number;
    discount: number;
    gst: number;
    total: number;
  };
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
  arrival: string | null;
  arrivalTime: string | null;
  departure: string | null;
  departureTime: string | null;
  stops: QuoteStop[];
  refresh: { cityId: string; city: string; rooms: number } | null;
  days: { date: string; title: string; description: string | null; steps: QuoteStep[] }[];
  vehicle: { vehicleId: string; name: string; seats: number; kmPerDay: number; count: number; days: number } | null;
  options: QuoteOption[];
  document: QuoteDocument;
  gstPercent: number;
  validUntil: string;
  acceptedOption: number | null;
  sentAt: string | null;
  createdAt: string;
  bookingId: string | null; // set when the customer said yes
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
> & { options: { name: string; total: number }[]; bookingId: string | null };

export const paymentMethods = { upi: "UPI", bank: "Bank transfer", cash: "Cash", card: "Card" } as const;
export type PaymentMethod = keyof typeof paymentMethods;

export type Payment = {
  id: string;
  amount: number;
  method: PaymentMethod;
  paidOn: string;
  reference: string | null;
  receivedByName: string;
};

// One hotel of a booked trip. Each one gets its own voucher.
export type BookingStay = {
  id: string;
  position: number;
  cityId: string;
  city: string;
  hotelId: string;
  hotel: string;
  address: string | null;
  phone: string | null;
  checkIn: string;
  checkOut: string; // the same day for a room to freshen up
  roomLines: RoomLine[];
  hotelReference: string | null;
  confirmedAt: string | null;
  voucherSentAt: string | null;
};

export type Driver = { name: string; phone: string; vehicle: string };
export type BookingDriver = Driver & { id: string; sentAt: string | null };

export type Booking = Pick<
  Quote,
  | "enquiryId"
  | "customerId"
  | "customerName"
  | "customerPhone"
  | "salesName"
  | "salesPhone"
  | "title"
  | "startDate"
  | "nights"
  | "adults"
  | "childrenAges"
  | "arrival"
  | "arrivalTime"
  | "departure"
  | "departureTime"
  | "stops"
  | "days"
  | "document"
> & {
  id: string;
  number: number;
  bookedOn: string;
  quoteId: string;
  quoteNumber: number;
  quoteVersion: number;
  status: QuoteStatus; // "accepted", or "rejected" when the customer cancelled
  guestName: string;
  confirmationSentAt: string | null;
  vehicle: { name: string; count: number; days: number; kmPerDay: number } | null;
  total: number;
  paid: number;
  stays: BookingStay[];
  drivers: BookingDriver[];
  needsDriver: boolean; // a driver is missing, or does not have the newest plan
  payments: Payment[];
  bookingNotes: string;
  voucherNotes: string;
};

export type BookingRow = Pick<
  Booking,
  | "id"
  | "number"
  | "bookedOn"
  | "guestName"
  | "confirmationSentAt"
  | "status"
  | "customerPhone"
  | "title"
  | "startDate"
  | "nights"
  | "stops"
  | "total"
  | "paid"
  | "needsDriver"
> & { stayCount: number; confirmedCount: number; sentCount: number };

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
      assignedToName: string | null;
      customerName: string;
      customerPhone: string;
      destination: string | null;
      status: Status;
      nextFollowUpAt: string;
    }[];
  };
  quotes: { waiting: number; drafts: number; wonCount: number; wonValue: number };
  trips: Pick<QuoteRow, "id" | "title" | "customerName" | "startDate" | "nights" | "stops" | "bookingId">[];
  setup: { hotelRates: boolean; vehicles: boolean; dayTemplates: boolean; paymentDetails: boolean };
};
