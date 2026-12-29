"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, Table } from "@/components/list";
import { api } from "@/lib/api";
import { numberOrNull } from "@/lib/form-data";
import { formatDate, formatRupees } from "@/lib/format";
import { mealPlans, type HotelRate } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export function HotelRates({ hotelId }: { hotelId: string }) {
  const url = `/hotels/${hotelId}/rates`;
  const rates = useApi<HotelRate[]>(url);
  const [editing, setEditing] = useState<HotelRate | "new" | null>(null);
  const [deleting, setDeleting] = useState<HotelRate | null>(null);

  const rate = editing === "new" ? null : editing;
  // Suggested while typing, so "Deluxe" is always spelled the same way
  const roomTypes = [...new Set(rates.data?.map((r) => r.roomType))];

  async function save(data: FormData) {
    const body = {
      roomType: data.get("roomType"),
      mealPlan: data.get("mealPlan"),
      startDate: data.get("startDate"),
      endDate: data.get("endDate"),
      b2bPrice: numberOrNull(data, "b2bPrice"),
      extraBedPrice: numberOrNull(data, "extraBedPrice") ?? 0,
    };
    if (rate) await api(`${url}/${rate.id}`, { method: "PATCH", body });
    else await api(url, { method: "POST", body });
    setEditing(null);
    rates.reload();
  }

  async function remove() {
    await api(`${url}/${deleting?.id}`, { method: "DELETE" });
    setDeleting(null);
    rates.reload();
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">Room rates</h2>
        <Button variant="primary" onClick={() => setEditing("new")}>
          Add rate
        </Button>
      </div>

      <DataView state={rates} isEmpty={(rows) => rows.length === 0} empty="No rates yet. Add one for each season.">
        {(rows) => (
          <Table head={["Room", "Meal plan", "Season", "B2B price", "Extra bed", ""]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">{row.roomType}</Cell>
                <Cell>
                  {row.mealPlan} <span className="text-muted">{mealPlans[row.mealPlan]}</span>
                </Cell>
                <Cell className="whitespace-nowrap">
                  {formatDate(row.startDate)} to {formatDate(row.endDate)}
                </Cell>
                <Cell>{formatRupees(row.b2bPrice)}</Cell>
                <Cell>{formatRupees(row.extraBedPrice)}</Cell>
                <ActionsCell>
                  <Button variant="quiet" onClick={() => setEditing(row)}>Edit</Button>
                  <Button variant="quiet" onClick={() => setDeleting(row)}>Delete</Button>
                </ActionsCell>
              </tr>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog title={rate ? "Edit rate" : "Add rate"} submitLabel="Save rate" onSubmit={save} onClose={() => setEditing(null)}>
          <FieldRow>
            <TextField label="Room type" name="roomType" list="room-types" defaultValue={rate?.roomType} required />
            <SelectField label="Meal plan" name="mealPlan" defaultValue={rate?.mealPlan ?? "CP"}>
              {Object.entries(mealPlans).map(([code, meaning]) => (
                <option key={code} value={code}>
                  {code}: {meaning}
                </option>
              ))}
            </SelectField>
          </FieldRow>
          <datalist id="room-types">
            {roomTypes.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
          <FieldRow>
            <TextField label="First night" name="startDate" type="date" defaultValue={rate?.startDate} required />
            <TextField label="Last night" name="endDate" type="date" defaultValue={rate?.endDate} required />
          </FieldRow>
          <FieldRow>
            <TextField label="B2B price (₹)" name="b2bPrice" type="number" min={1} defaultValue={rate?.b2bPrice} hint="Per room, per night" required />
            <TextField label="Extra bed (₹)" name="extraBedPrice" type="number" min={0} defaultValue={rate?.extraBedPrice ?? 0} hint="Per night" />
          </FieldRow>
        </FormDialog>
      )}
      {deleting && (
        <DeleteDialog
          title="Delete this rate?"
          message={`${deleting.roomType}, ${deleting.mealPlan}, ${formatDate(deleting.startDate)} to ${formatDate(deleting.endDate)}`}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
