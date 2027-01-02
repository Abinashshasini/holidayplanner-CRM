"use client";

import type { City, DayTemplate, Hotel, Place, TripPackage, Vehicle } from "@/lib/types";
import { useApi, type ApiState } from "@/lib/use-api";
import type { BuilderData, QuoteDefaults } from "./quote-builder";

// Loads every list the builder needs, and joins them into one state for <DataView>
export function useBuilderData(): ApiState<BuilderData> {
  const cities = useApi<City[]>("/cities");
  const places = useApi<Place[]>("/places");
  const templates = useApi<DayTemplate[]>("/day-templates");
  const hotels = useApi<Hotel[]>("/hotels?isActive=true");
  const vehicles = useApi<Vehicle[]>("/vehicles");
  const packages = useApi<TripPackage[]>("/packages");
  const defaults = useApi<QuoteDefaults>("/quotes/defaults");

  const all = [cities, places, templates, hotels, vehicles, packages, defaults];
  const isReady = cities.data && places.data && templates.data && hotels.data && vehicles.data && packages.data && defaults.data;
  return {
    data: isReady
      ? {
          cities: cities.data!,
          places: places.data!,
          templates: templates.data!,
          hotels: hotels.data!,
          vehicles: vehicles.data!.filter((vehicle) => vehicle.isActive),
          packages: packages.data!,
          defaults: defaults.data!,
        }
      : undefined,
    error: all.find((state) => state.error)?.error,
    loading: all.some((state) => state.loading),
    reload: () => all.forEach((state) => state.reload()),
  };
}
