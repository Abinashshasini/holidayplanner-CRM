"use client";

import { Car } from "lucide-react";
import { SelectField } from "@/components/form";
import { Panel } from "@/components/panel";
import type { SectionProps } from "./quote-builder";
import { Stepper } from "./stepper";

export function CarSection({ draft, update, data }: SectionProps) {
  const { vehicle, days } = draft;
  const setVehicle = (change: Partial<NonNullable<typeof vehicle>>) =>
    update((old) => ({ ...old, vehicle: old.vehicle && { ...old.vehicle, ...change } }));

  return (
    <div id="car" className="scroll-mt-28">
      <Panel
        title="Car"
        icon={Car}
        action={
          <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={vehicle !== null}
              onChange={(event) => {
                const next = event.target.checked ? { vehicleId: "", count: 1, days: days.length } : null;
                update((old) => ({ ...old, vehicle: next }));
              }}
            />
            They need a car
          </label>
        }
      >
        {vehicle ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <SelectField
                label="Car"
                name="vehicle"
                value={vehicle.vehicleId}
                onChange={(event) => setVehicle({ vehicleId: event.target.value })}
              >
                <option value="">Choose a car</option>
                {data.vehicles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.seats} seats, {item.kmPerDay} km a day)
                  </option>
                ))}
              </SelectField>
            </div>
            <Stepper label="How many cars" unit="car" value={vehicle.count} min={1} max={20} onChange={(count) => setVehicle({ count })} />
            <Stepper
              label="Days with the car"
              unit="day"
              value={vehicle.days}
              min={1}
              max={days.length}
              onChange={(n) => setVehicle({ days: n })}
            />
          </div>
        ) : (
          <p className="text-muted">This quote has no car.</p>
        )}
      </Panel>
    </div>
  );
}
