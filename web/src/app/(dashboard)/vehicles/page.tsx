"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CarArt } from "@/components/art/car-art";
import { Button } from "@/components/button";
import { FormDialog } from "@/components/dialog";
import { Checkbox, FieldRow, TextField } from "@/components/form";
import { ActionsCell, ActiveBadge, Cell, DataView, EditButton, PageHeader, Row, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { isChecked, numberOrNull } from "@/lib/form-data";
import { formatRupees } from "@/lib/format";
import type { Vehicle } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function VehiclesPage() {
  const { isAdmin } = useUser();
  const vehicles = useApi<Vehicle[]>("/vehicles");
  const [editing, setEditing] = useState<Vehicle | "new" | null>(null);

  const vehicle = editing === "new" ? null : editing;

  async function save(data: FormData) {
    const body = {
      name: data.get("name"),
      seats: numberOrNull(data, "seats"),
      pricePerDay: numberOrNull(data, "pricePerDay"),
      kmPerDay: numberOrNull(data, "kmPerDay"),
      isActive: isChecked(data, "isActive"),
    };
    if (vehicle) await api(`/vehicles/${vehicle.id}`, { method: "PATCH", body });
    else await api("/vehicles", { method: "POST", body });
    setEditing(null);
    vehicles.reload();
  }

  return (
    <>
      <PageHeader title="Vehicles" description="Switch a vehicle off when you stop using it. Old quotes will still need it.">
        {isAdmin && (
          <Button variant="primary" onClick={() => setEditing("new")}>
            <Plus aria-hidden className="size-4" /> Add vehicle
          </Button>
        )}
      </PageHeader>

      <DataView state={vehicles} isEmpty={(rows) => rows.length === 0} empty="No vehicles yet.">
        {(rows) => (
          <Table head={["Vehicle", "Seats", "Km per day", ...(isAdmin ? ["Price per day"] : []), "Status", ...(isAdmin ? [""] : [])]}>
            {rows.map((row) => (
              <Row key={row.id}>
                <Cell>
                  <div className="flex items-center gap-4 font-medium">
                    <CarArt seats={row.seats} className="w-24 shrink-0" />
                    {row.name}
                  </div>
                </Cell>
                <Cell>{row.seats} seats</Cell>
                <Cell label="Included each day:">{row.kmPerDay} km</Cell>
                {isAdmin && (
                  <Cell label="Price per day:" className="font-medium tabular-nums">
                    {formatRupees(row.pricePerDay ?? 0)}
                  </Cell>
                )}
                <Cell onPhone="corner">
                  <ActiveBadge isActive={row.isActive} />
                </Cell>
                {isAdmin && (
                  <ActionsCell>
                    <EditButton name={row.name} onClick={() => setEditing(row)} />
                  </ActionsCell>
                )}
              </Row>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog title={vehicle ? "Change vehicle" : "Add vehicle"} submitLabel="Save" onSubmit={save} onClose={() => setEditing(null)}>
          <TextField label="Vehicle name" name="name" defaultValue={vehicle?.name} required />
          <FieldRow>
            <TextField label="Seats" name="seats" type="number" min={1} defaultValue={vehicle?.seats} required />
            <TextField
              label="Price per day (₹)"
              name="pricePerDay"
              type="number"
              min={1}
              defaultValue={vehicle?.pricePerDay}
              hint="Includes toll and parking"
              required
            />
          </FieldRow>
          <TextField
            label="Kilometres per day"
            name="kmPerDay"
            type="number"
            min={1}
            defaultValue={vehicle?.kmPerDay ?? 120}
            hint="The daily price covers this distance. It is printed on the quote."
            required
          />
          <Checkbox label="In use" name="isActive" defaultChecked={vehicle?.isActive ?? true} />
        </FormDialog>
      )}
    </>
  );
}
