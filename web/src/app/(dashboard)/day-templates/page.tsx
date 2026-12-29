"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { TextArea, TextField } from "@/components/form";
import { DataView, PageHeader } from "@/components/list";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { textOrNull } from "@/lib/form-data";
import type { DayTemplate, Place } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { PlacePicker } from "./place-picker";

export default function DayTemplatesPage() {
  const { isAdmin } = useUser();
  const templates = useApi<DayTemplate[]>("/day-templates");
  const places = useApi<Place[]>(isAdmin ? "/places" : null);
  const [editing, setEditing] = useState<DayTemplate | "new" | null>(null);
  const [deleting, setDeleting] = useState<DayTemplate | null>(null);
  const [placeIds, setPlaceIds] = useState<string[]>([]);

  const template = editing === "new" ? null : editing;

  function open(target: DayTemplate | "new") {
    setPlaceIds(target === "new" ? [] : target.places.map((place) => place.id));
    setEditing(target);
  }

  async function save(data: FormData) {
    const body = { title: data.get("title"), description: textOrNull(data, "description"), placeIds };
    if (template) await api(`/day-templates/${template.id}`, { method: "PATCH", body });
    else await api("/day-templates", { method: "POST", body });
    setEditing(null);
    templates.reload();
  }

  async function remove() {
    await api(`/day-templates/${deleting?.id}`, { method: "DELETE" });
    setDeleting(null);
    templates.reload();
  }

  return (
    <>
      <PageHeader title="Day templates" description="A ready-made day: what to say, and which places to visit in order.">
        {isAdmin && (
          <Button variant="primary" disabled={!places.data} onClick={() => open("new")}>
            Add day template
          </Button>
        )}
      </PageHeader>

      <DataView state={templates} isEmpty={(rows) => rows.length === 0} empty="No day templates yet.">
        {(rows) => (
          <ul className="grid gap-4 md:grid-cols-2">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-col rounded-lg border border-line bg-white p-5">
                <h2 className="font-bold text-balance">{row.title}</h2>
                {row.description && <p className="mt-1 text-sm whitespace-pre-line text-muted">{row.description}</p>}
                <ol className="mt-4 flex-1 border-l-2 border-marigold pl-4 text-sm">
                  {row.places.map((place) => (
                    <li key={place.id} className="py-1">
                      {place.name} <span className="text-muted">{place.city}</span>
                    </li>
                  ))}
                </ol>
                {isAdmin && (
                  <div className="mt-3 flex gap-3">
                    <Button variant="quiet" disabled={!places.data} onClick={() => open(row)}>Edit</Button>
                    <Button variant="quiet" onClick={() => setDeleting(row)}>Delete</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </DataView>

      {editing && (
        <FormDialog
          title={template ? "Edit day template" : "Add day template"}
          submitLabel="Save day template"
          onSubmit={save}
          onClose={() => setEditing(null)}
        >
          <TextField label="Title" name="title" defaultValue={template?.title} required />
          <TextArea label="Description" name="description" defaultValue={template?.description ?? ""} />
          <PlacePicker places={places.data ?? []} value={placeIds} onChange={setPlaceIds} />
        </FormDialog>
      )}
      {deleting && (
        <DeleteDialog
          title={`Delete “${deleting.title}”?`}
          message="The places in it are kept."
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
