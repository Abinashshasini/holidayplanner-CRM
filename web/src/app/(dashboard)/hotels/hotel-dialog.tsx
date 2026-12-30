"use client";

import { FormDialog } from "@/components/dialog";
import { Checkbox, FieldRow, SelectField, TextField } from "@/components/form";
import { api } from "@/lib/api";
import { isChecked, numberOrNull, textOrNull } from "@/lib/form-data";
import type { City, Hotel } from "@/lib/types";

type Props = { hotel: Hotel | null; cities: City[]; onSaved: () => void; onClose: () => void };

export function HotelDialog({ hotel, cities, onSaved, onClose }: Props) {
  async function save(data: FormData) {
    const body = {
      cityId: data.get("cityId"),
      name: data.get("name"),
      address: textOrNull(data, "address"),
      mapsUrl: textOrNull(data, "mapsUrl"),
      phone: textOrNull(data, "phone"),
      stars: numberOrNull(data, "stars"),
      margin: numberOrNull(data, "margin") ?? 0,
      offersRefresh: isChecked(data, "offersRefresh"),
      isActive: isChecked(data, "isActive"),
    };
    if (hotel) await api(`/hotels/${hotel.id}`, { method: "PATCH", body });
    else await api("/hotels", { method: "POST", body });
    onSaved();
  }

  return (
    <FormDialog title={hotel ? "Change hotel" : "Add hotel"} submitLabel="Save" onSubmit={save} onClose={onClose}>
      <FieldRow>
        <TextField label="Hotel name" name="name" defaultValue={hotel?.name} required />
        <SelectField label="City" name="cityId" defaultValue={hotel?.cityId ?? ""} required>
          <option value="">Choose a city</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </SelectField>
      </FieldRow>
      <TextField label="Address" name="address" defaultValue={hotel?.address ?? ""} />
      <TextField label="Google Maps link" name="mapsUrl" type="url" placeholder="https://" defaultValue={hotel?.mapsUrl ?? ""} />
      <FieldRow>
        <TextField label="Phone" name="phone" type="tel" defaultValue={hotel?.phone ?? ""} />
        <SelectField label="Stars" name="stars" defaultValue={hotel?.stars ?? ""}>
          <option value="">Not rated</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </SelectField>
      </FieldRow>
      <TextField
        label="Our margin (₹)"
        name="margin"
        type="number"
        min={0}
        defaultValue={hotel?.margin ?? 0}
        hint="We add this to the hotel price, for each room and night"
      />
      <div className="flex flex-wrap gap-6">
        <Checkbox label="Has refreshment rooms for early arrivals" name="offersRefresh" defaultChecked={hotel?.offersRefresh} />
        <Checkbox label="In use" name="isActive" defaultChecked={hotel?.isActive ?? true} />
      </div>
    </FormDialog>
  );
}
