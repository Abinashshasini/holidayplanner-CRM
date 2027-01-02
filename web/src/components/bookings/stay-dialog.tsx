"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { FormDialog } from "@/components/dialog";
import { Checkbox, FieldRow, SelectField, TextArea, TextField } from "@/components/form";
import { api } from "@/lib/api";
import { changeAt } from "@/lib/day-plan";
import { formatDate } from "@/lib/format";
import { mealPlans, type BookingStay, type Hotel, type MealPlan, type RoomLine } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Stepper } from "../quote-builder/stepper";

type Props = {
  bookingId: string;
  stay: BookingStay;
  isAnswer: boolean; // opened with "The hotel said yes"
  onSaved: () => void;
  onClose: () => void;
};

export function StayDialog({ bookingId, stay, isAnswer, onSaved, onClose }: Props) {
  const hotels = useApi<Hotel[]>(`/hotels?isActive=true&cityId=${stay.cityId}`);
  const [hotelId, setHotelId] = useState(stay.hotelId);
  const [address, setAddress] = useState(stay.address ?? "");
  const [phone, setPhone] = useState(stay.phone ?? "");
  const [isConfirmed, setIsConfirmed] = useState(isAnswer || stay.confirmedAt !== null);

  const [lines, setLines] = useState(stay.roomLines);
  const setLine = (index: number, change: Partial<RoomLine>) => setLines((old) => changeAt(old, index, change));

  const list = hotels.data ?? [];
  const isDayUse = stay.checkIn === stay.checkOut;

  function chooseHotel(id: string) {
    const hotel = list.find((item) => item.id === id);
    setHotelId(id);
    setAddress(hotel?.address ?? "");
    setPhone(hotel?.phone ?? "");
  }

  async function save(data: FormData) {
    const text = (name: string) => String(data.get(name) ?? "");
    await api(`/bookings/${bookingId}/stays/${stay.id}`, {
      method: "PUT",
      body: {
        hotelId,
        roomLines: lines,
        address,
        phone,
        hotelReference: text("hotelReference"),
        isConfirmed,
      },
    });
    onSaved();
    onClose();
  }

  return (
    <FormDialog title={`Hotel in ${stay.city}`} submitLabel="Save" onSubmit={save} onClose={onClose}>
      <p className="rounded-box bg-band px-4 py-3">
        {isDayUse ? `${formatDate(stay.checkIn)}, a few hours on arrival` : `${formatDate(stay.checkIn)} to ${formatDate(stay.checkOut)}`}
      </p>
      <SelectField
        label="Hotel"
        name="hotelId"
        value={hotelId}
        onChange={(event) => chooseHotel(event.target.value)}
        hint="Is it full? Choose another hotel here."
      >
        {/* The booked hotel may be switched off by now, but it is still the booked one */}
        {!list.some((hotel) => hotel.id === stay.hotelId) && <option value={stay.hotelId}>{stay.hotel}</option>}
        {list.map((hotel) => (
          <option key={hotel.id} value={hotel.id}>
            {hotel.name}
            {hotel.stars ? `, ${hotel.stars} star` : ""}
          </option>
        ))}
      </SelectField>
      {lines.map((line, i) => (
        <div key={i} className="space-y-3">
          <FieldRow>
            <TextField
              label="Room type"
              name={`roomLines.${i}.roomType`}
              value={line.roomType}
              onChange={(event) => setLine(i, { roomType: event.target.value })}
              maxLength={50}
              required
            />
            <SelectField
              label="Meals"
              name={`roomLines.${i}.mealPlan`}
              value={line.mealPlan}
              onChange={(event) => setLine(i, { mealPlan: event.target.value as MealPlan })}
            >
              {Object.entries(mealPlans).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
          </FieldRow>
          <div className="flex flex-wrap items-center gap-2.5">
            <Stepper label="Rooms" unit="room" value={line.rooms} min={1} max={50} onChange={(rooms) => setLine(i, { rooms })} />
            <Stepper
              label="Extra beds"
              unit="extra bed"
              value={line.extraBeds}
              max={100}
              onChange={(extraBeds) => setLine(i, { extraBeds })}
            />
            {lines.length > 1 && (
              <button
                type="button"
                aria-label={`Remove ${line.roomType || "these rooms"}`}
                title="Remove"
                onClick={() => setLines(lines.filter((_, n) => n !== i))}
                className="ml-auto grid size-11 place-items-center rounded-box text-muted hover:bg-danger-soft hover:text-danger"
              >
                <X className="size-4.5" />
              </button>
            )}
          </div>
        </div>
      ))}
      {lines.length < 8 && (
        <Button
          variant="quiet"
          className="-ml-2 px-3!"
          onClick={() => setLines([...lines, { ...lines[lines.length - 1], roomType: "", rooms: 1, extraBeds: 0 }])}
        >
          <Plus aria-hidden className="size-4" /> Another room type
        </Button>
      )}
      <TextArea
        label="Hotel address"
        name="address"
        rows={2}
        maxLength={300}
        value={address}
        onChange={(event) => setAddress(event.target.value)}
        hint="It is printed on the voucher. Write it once: we keep it for the next booking."
      />
      <FieldRow>
        <TextField label="Hotel phone" name="phone" maxLength={50} value={phone} onChange={(event) => setPhone(event.target.value)} />
        <TextField
          label="The hotel's booking number"
          name="hotelReference"
          maxLength={100}
          defaultValue={stay.hotelReference ?? ""}
          hint="Only if they gave you one."
        />
      </FieldRow>
      <Checkbox
        label="The hotel said yes. The rooms are booked."
        checked={isConfirmed}
        onChange={(event) => setIsConfirmed(event.target.checked)}
      />
    </FormDialog>
  );
}
