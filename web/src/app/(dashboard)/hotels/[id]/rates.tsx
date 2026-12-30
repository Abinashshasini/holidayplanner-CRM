"use client";

import { IndianRupee, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, DeleteButton, EditButton, Table } from "@/components/list";
import { Panel } from "@/components/panel";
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
    <Panel
      title="Room rates"
      icon={IndianRupee}
      flush
      className="mt-5"
      action={
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus aria-hidden className="size-4" /> Add rate
        </Button>
      }
    >
      <DataView state={rates} isEmpty={(rows) => rows.length === 0} empty="No rates yet. Add one for each season.">
        {(rows) => (
          <Table head={["Room", "Meals", "Season", "Price we pay", "Extra bed", ""]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">{row.roomType}</Cell>
                <Cell>
                  {mealPlans[row.mealPlan]} <span className="text-muted">({row.mealPlan})</span>
                </Cell>
                <Cell className="whitespace-nowrap">
                  {formatDate(row.startDate)} to {formatDate(row.endDate)}
                </Cell>
                <Cell className="font-medium">{formatRupees(row.b2bPrice)}</Cell>
                <Cell>{formatRupees(row.extraBedPrice)}</Cell>
                <ActionsCell>
                  <EditButton name={row.roomType} onClick={() => setEditing(row)} />
                  <DeleteButton name={row.roomType} onClick={() => setDeleting(row)} />
                </ActionsCell>
              </tr>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog title={rate ? "Change rate" : "Add rate"} submitLabel="Save" onSubmit={save} onClose={() => setEditing(null)}>
          <FieldRow>
            <TextField label="Room type" name="roomType" list="room-types" defaultValue={rate?.roomType} required />
            <SelectField label="Meals" name="mealPlan" defaultValue={rate?.mealPlan ?? "CP"}>
              {Object.entries(mealPlans).map(([code, meaning]) => (
                <option key={code} value={code}>
                  {meaning} ({code})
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
            <TextField
              label="Price we pay (₹)"
              name="b2bPrice"
              type="number"
              min={1}
              defaultValue={rate?.b2bPrice}
              hint="Per room, per night"
              required
            />
            <TextField
              label="Extra bed (₹)"
              name="extraBedPrice"
              type="number"
              min={0}
              defaultValue={rate?.extraBedPrice ?? 0}
              hint="Per night"
            />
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
    </Panel>
  );
}
