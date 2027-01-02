import type { MealPlan } from "./types";

// Who sleeps where: how many rooms a group needs, and who still has no bed.

// One kind of room in one hotel: "4 triple rooms with breakfast"
export type StayDraft = {
  hotelId: string;
  roomType: string;
  sleeps: number;
  mealPlan: MealPlan | "";
  rooms: number;
  extraBeds: number;
  similar: string;
};

type Beds = { rooms: number; extraBeds: number };
type Travellers = { adults: number; childrenAges: number[] };

// A child under 12 shares the parents' bed. Everyone else needs one.
export const countSleepers = ({ adults, childrenAges }: Travellers) => adults + childrenAges.filter((age) => age >= 12).length;

export const countBeds = (lines: (Beds & { sleeps: number })[]) =>
  lines.reduce((sum, line) => sum + line.rooms * line.sleeps + line.extraBeds, 0);

// Full rooms first. An extra bed is for the last person only, and never for two adults in place of a room.
export function suggestRooms(travellers: Travellers, sleeps = 2): Beds {
  const sleepers = countSleepers(travellers);
  const rooms = Math.max(Math.ceil(travellers.adults / sleeps), Math.ceil(sleepers / (sleeps + 1)));
  return { rooms, extraBeds: Math.max(0, sleepers - rooms * sleeps) };
}

export const emptyStay = (beds: Beds): StayDraft => ({ hotelId: "", roomType: "", sleeps: 2, mealPlan: "", similar: "", ...beds });

// A room for more or fewer people was chosen, so another number of rooms is needed.
// With more kinds of rooms, this one is for the people that the others leave over.
export function fitRooms(lines: StayDraft[], index: number, sleeps: number, travellers: Travellers): Beds {
  if (lines.length === 1) return suggestRooms(travellers, sleeps);
  const left = countSleepers(travellers) - countBeds(lines.filter((_, i) => i !== index));
  return { rooms: Math.max(1, Math.ceil(left / sleeps)), extraBeds: 0 };
}

// "1 person has no bed", or nothing when everyone has one
export function missingBeds(lines: StayDraft[], travellers: Travellers) {
  if (lines.length === 0 || lines.some((line) => !line.roomType)) return 0;
  return Math.max(0, countSleepers(travellers) - countBeds(lines));
}
