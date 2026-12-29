"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { FormDialog } from "@/components/dialog";
import { Checkbox, FieldRow, TextField } from "@/components/form";
import { ActionsCell, ActiveBadge, Cell, DataView, PageHeader, Table } from "@/components/list";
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
            Add vehicle
          </Button>
        )}
      </PageHeader>

      <DataView state={vehicles} isEmpty={(rows) => rows.length === 0} empty="No vehicles yet.">
        {(rows) => (
          <Table head={["Vehicle", "Seats", ...(isAdmin ? ["Price per day"] : []), "Status", ...(isAdmin ? [""] : [])]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">{row.name}</Cell>
                <Cell>{row.seats}</Cell>
                {isAdmin && <Cell>{formatRupees(row.pricePerDay ?? 0)}</Cell>}
                <Cell>
                  <ActiveBadge isActive={row.isActive} />
                </Cell>
                {isAdmin && (
                  <ActionsCell>
                    <Button variant="quiet" onClick={() => setEditing(row)}>Edit</Button>
                  </ActionsCell>
                )}
              </tr>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog title={vehicle ? "Edit vehicle" : "Add vehicle"} submitLabel="Save vehicle" onSubmit={save} onClose={() => setEditing(null)}>
          <TextField label="Vehicle name" name="name" defaultValue={vehicle?.name} required />
          <FieldRow>
            <TextField label="Seats" name="seats" type="number" min={1} defaultValue={vehicle?.seats} required />
            <TextField label="Price per day (₹)" name="pricePerDay" type="number" min={1} defaultValue={vehicle?.pricePerDay} hint="Includes toll and parking" required />
          </FieldRow>
          <Checkbox label="Active" name="isActive" defaultChecked={vehicle?.isActive ?? true} />
        </FormDialog>
      )}
    </>
  );
}
