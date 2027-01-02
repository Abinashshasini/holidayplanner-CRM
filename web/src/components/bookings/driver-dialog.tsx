"use client";

import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { TextField } from "@/components/form";
import { api } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import type { Booking, BookingDriver, Driver } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type Props = {
  booking: Booking;
  driver?: BookingDriver; // without one, it is a new driver
  onSaved: (booking: Booking) => void;
  onClose: () => void;
};

export function DriverDialog({ booking, driver, onSaved, onClose }: Props) {
  const known = useApi<Driver[]>("/bookings/drivers");
  const [name, setName] = useState(driver?.name ?? "");
  const [phone, setPhone] = useState(driver ? formatPhone(driver.phone) : "");
  const [vehicle, setVehicle] = useState(driver?.vehicle ?? booking.vehicle?.name ?? "");

  // A driver we had before: his number and his car come along
  function changeName(value: string) {
    setName(value);
    const same = known.data?.find((item) => item.name.toLowerCase() === value.trim().toLowerCase());
    if (!same) return;
    setPhone(formatPhone(same.phone));
    setVehicle(same.vehicle);
  }

  async function save() {
    const path = `/bookings/${booking.id}/drivers${driver ? `/${driver.id}` : ""}`;
    onSaved(await api<Booking>(path, { method: driver ? "PUT" : "POST", body: { name, phone, vehicle } }));
  }

  return (
    <FormDialog title={driver ? "Change the driver" : "Who drives?"} submitLabel="Save driver" onSubmit={save} onClose={onClose}>
      <TextField
        label="Driver name"
        name="name"
        list="known-drivers"
        maxLength={100}
        value={name}
        onChange={(event) => changeName(event.target.value)}
        required
      />
      <datalist id="known-drivers">
        {known.data?.map((item) => (
          <option key={item.phone} value={item.name}>
            {item.vehicle}
          </option>
        ))}
      </datalist>
      <TextField
        label="His WhatsApp number"
        name="phone"
        type="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        required
      />
      <TextField
        label="Car"
        name="vehicle"
        maxLength={100}
        placeholder="20 seater Tempo Traveller, OD 02 AB 1234"
        hint="You can add the number plate."
        value={vehicle}
        onChange={(event) => setVehicle(event.target.value)}
        required
      />
    </FormDialog>
  );
}
