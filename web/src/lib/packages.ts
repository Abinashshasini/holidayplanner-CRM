import { cityNames, plural } from "./format";
import type { PackagePlan } from "./types";

// "4 nights: Puri, Bhubaneswar"
export function packageSummary({ stops, days }: PackagePlan) {
  const nights = days.length - 1;
  const hasTrain = stops.some((stop) => stop.cityId === null);
  return `${plural(nights, "night")}: ${[...new Set(cityNames(stops))].join(", ")}${hasTrain ? ", one night on the train" : ""}`;
}
