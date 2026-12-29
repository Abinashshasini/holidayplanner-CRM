"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { SelectField, TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, Filters, FilterSelect, PageHeader, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import type { City, Place } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function PlacesPage() {
  const { isAdmin } = useUser();
  const [cityId, setCityId] = useState("");
  const cities = useApi<City[]>("/cities");
  const places = useApi<Place[]>(cityId ? `/places?cityId=${cityId}` : "/places");
  const [editing, setEditing] = useState<Place | "new" | null>(null);
  const [deleting, setDeleting] = useState<Place | null>(null);

  const place = editing === "new" ? null : editing;
  const cityOptions = cities.data?.map((city) => (
    <option key={city.id} value={city.id}>
      {city.name}
    </option>
  ));

  async function save(data: FormData) {
    const body = { cityId: data.get("cityId"), name: data.get("name") };
    if (place) await api(`/places/${place.id}`, { method: "PATCH", body });
    else await api("/places", { method: "POST", body });
    setEditing(null);
    places.reload();
  }

  async function remove() {
    await api(`/places/${deleting?.id}`, { method: "DELETE" });
    setDeleting(null);
    places.reload();
  }

  return (
    <>
      <PageHeader title="Places" description="Sights you can add to a day template.">
        {isAdmin && (
          <Button variant="primary" disabled={!cities.data} onClick={() => setEditing("new")}>
            Add place
          </Button>
        )}
      </PageHeader>

      <Filters>
        <FilterSelect aria-label="City" value={cityId} onChange={(e) => setCityId(e.target.value)}>
          <option value="">All cities</option>
          {cityOptions}
        </FilterSelect>
      </Filters>

      <DataView state={places} isEmpty={(rows) => rows.length === 0} empty="No places here yet.">
        {(rows) => (
          <Table head={isAdmin ? ["Place", "City", ""] : ["Place", "City"]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">{row.name}</Cell>
                <Cell>{row.city}</Cell>
                {isAdmin && (
                  <ActionsCell>
                    <Button variant="quiet" onClick={() => setEditing(row)}>Edit</Button>
                    <Button variant="quiet" onClick={() => setDeleting(row)}>Delete</Button>
                  </ActionsCell>
                )}
              </tr>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog
          title={place ? "Edit place" : "Add place"}
          submitLabel="Save place"
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          <SelectField label="City" name="cityId" defaultValue={place?.cityId ?? cityId} required>
            <option value="">Choose a city</option>
            {cityOptions}
          </SelectField>
          <TextField label="Place name" name="name" defaultValue={place?.name} required />
        </FormDialog>
      )}
      {deleting && (
        <DeleteDialog
          title={`Delete ${deleting.name}?`}
          message="A place that is used in a day template cannot be deleted."
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
