"use client";

import { IndianRupee, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, DeleteButton, EditButton, Row, Table } from "@/components/list";
import { Panel } from "@/components/panel";
import { Tag } from "@/components/tag";
import { api } from "@/lib/api";
import { numberOrNull } from "@/lib/form-data";
import { formatDate, formatRupees, plural } from "@/lib/format";
import { mealPlans, type HotelRate } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const usualRooms = ["Double", "Double, sea view", "Triple", "Triple, sea view", "Family suite"];

// The name usually says it: a triple room is for 3
const sleepsIn = (roomType: string) => (/triple/i.test(roomType) ? 3 : /family|four|quad/i.test(roomType) ? 4 : 2);

export function HotelRates({ hotelId }: { hotelId: string }) {
  const url = `/hotels/${hotelId}/rates`;
  const rates = useApi<HotelRate[]>(url);
  const [editing, setEditing] = useState<HotelRate | "new" | null>(null);
  const [sleeps, setSleeps] = useState<number | "">(2);
  const [deleting, setDeleting] = useState<HotelRate | null>(null);
  const [showsEnded, setShowsEnded] = useState(false);
  const today = new Date().toLocaleDateString("en-CA"); // "2026-12-31"

  const rate = editing === "new" ? null : editing;
  // Suggested while typing, so "Deluxe" is always spelled the same way
  const roomTypes = [...new Set([...(rates.data?.map((r) => r.roomType) ?? []), ...usualRooms])];

  function openForm(row: HotelRate | "new") {
    setSleeps(row === "new" ? 2 : row.sleeps);
    setEditing(row);
  }

  async function save(data: FormData) {
    const body = {
      roomType: data.get("roomType"),
      sleeps: numberOrNull(data, "sleeps"),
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
      title="Room prices"
      hint="What we pay the hotel. Add one line for each room and season."
      icon={IndianRupee}
      flush
      className="mt-5"
      action={
        <Button variant="primary" onClick={() => openForm("new")}>
          <Plus aria-hidden className="size-4" /> Add price
        </Button>
      }
    >
      <DataView
        state={rates}
        isEmpty={(rows) => rows.length === 0}
        empty="No prices yet. Until you add one, nobody can choose this hotel in a quote."
      >
        {(rows) => {
          const ended = rows.filter((row) => row.endDate < today);
          const shown = showsEnded ? rows : rows.filter((row) => row.endDate >= today);
          return (
            <>
              {shown.length > 0 && (
                <Table head={["Room", "For", "Meals", "Season", "Price we pay", "Extra bed", ""]}>
                  {shown.map((row) => (
                    <Row key={row.id}>
                      <Cell className="font-medium">{row.roomType}</Cell>
                      <Cell className="whitespace-nowrap">{row.sleeps === 1 ? "1 person" : `${row.sleeps} people`}</Cell>
                      <Cell>
                        {mealPlans[row.mealPlan]} <span className="text-muted">({row.mealPlan})</span>
                      </Cell>
                      <Cell>
                        <span className="flex flex-wrap items-center gap-2 whitespace-nowrap">
                          {formatDate(row.startDate)} to {formatDate(row.endDate)}
                          {row.endDate < today && <Tag>Ended</Tag>}
                        </span>
                      </Cell>
                      <Cell onPhone="corner" className="font-medium tabular-nums">
                        {formatRupees(row.b2bPrice)}
                      </Cell>
                      <Cell label="Extra bed:" className="tabular-nums">
                        {formatRupees(row.extraBedPrice)}
                      </Cell>
                      <ActionsCell>
                        <EditButton name={row.roomType} onClick={() => openForm(row)} />
                        <DeleteButton name={row.roomType} onClick={() => setDeleting(row)} />
                      </ActionsCell>
                    </Row>
                  ))}
                </Table>
              )}
              {shown.length === 0 && <p className="p-5">All prices have ended. Add the prices of the new season.</p>}
              {ended.length > 0 && (
                <p className="border-t border-line p-2">
                  <Button variant="quiet" onClick={() => setShowsEnded(!showsEnded)}>
                    {showsEnded ? "Hide old prices" : `Show ${plural(ended.length, "old price")}`}
                  </Button>
                </p>
              )}
            </>
          );
        }}
      </DataView>

      {editing && (
        <FormDialog
          title={rate ? "Change room price" : "Add room price"}
          submitLabel="Save"
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          <FieldRow>
            <TextField
              label="Room type"
              name="roomType"
              list="room-types"
              placeholder="Triple, sea view"
              defaultValue={rate?.roomType}
              onChange={(event) => setSleeps(sleepsIn(event.target.value))}
              required
            />
            <TextField
              label="How many people sleep in it"
              name="sleeps"
              type="number"
              min={1}
              max={12}
              value={sleeps}
              onChange={(event) => setSleeps(event.target.value === "" ? "" : Number(event.target.value))}
              hint="Without an extra bed"
              required
            />
          </FieldRow>
          <FieldRow>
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
          title="Delete this price?"
          message={`${deleting.roomType}, ${deleting.mealPlan}, ${formatDate(deleting.startDate)} to ${formatDate(deleting.endDate)}`}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </Panel>
  );
}
