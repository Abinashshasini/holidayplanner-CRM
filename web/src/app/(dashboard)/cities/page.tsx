"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, PageHeader, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import type { City } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CitiesPage() {
  const { isAdmin } = useUser();
  const cities = useApi<City[]>("/cities");
  const [editing, setEditing] = useState<City | "new" | null>(null);
  const [deleting, setDeleting] = useState<City | null>(null);

  const city = editing === "new" ? null : editing;

  async function save(data: FormData) {
    const body = { name: data.get("name") };
    if (city) await api(`/cities/${city.id}`, { method: "PATCH", body });
    else await api("/cities", { method: "POST", body });
    setEditing(null);
    cities.reload();
  }

  async function remove() {
    await api(`/cities/${deleting?.id}`, { method: "DELETE" });
    setDeleting(null);
    cities.reload();
  }

  return (
    <>
      <PageHeader title="Cities" description="Places and hotels each belong to a city.">
        {isAdmin && (
          <Button variant="primary" onClick={() => setEditing("new")}>
            Add city
          </Button>
        )}
      </PageHeader>

      <DataView state={cities} isEmpty={(rows) => rows.length === 0} empty="No cities yet.">
        {(rows) => (
          <Table head={isAdmin ? ["City", ""] : ["City"]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">{row.name}</Cell>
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
          title={city ? "Edit city" : "Add city"}
          submitLabel="Save city"
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          <TextField label="City name" name="name" defaultValue={city?.name} required />
        </FormDialog>
      )}
      {deleting && (
        <DeleteDialog
          title={`Delete ${deleting.name}?`}
          message="A city that still has places or hotels cannot be deleted."
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
