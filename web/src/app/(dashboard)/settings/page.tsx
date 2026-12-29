"use client";

import { useState } from "react";
import { Form, FieldRow, TextField } from "@/components/form";
import { DataView, PageHeader } from "@/components/list";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { numberOrNull } from "@/lib/form-data";
import type { Settings } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function SettingsPage() {
  const { isAdmin } = useUser();
  const settings = useApi<Settings>(isAdmin ? "/settings" : null);
  const [isSaved, setIsSaved] = useState(false);

  if (!isAdmin) return <PageHeader title="Settings" description="Only an admin can open this page." />;

  async function save(data: FormData) {
    setIsSaved(false);
    await api("/settings", {
      method: "PATCH",
      body: { marginPercent: numberOrNull(data, "marginPercent"), gstPercent: numberOrNull(data, "gstPercent") },
    });
    setIsSaved(true);
  }

  return (
    <>
      <PageHeader title="Settings" description="Changes apply to new quotes only. Quotes you already made keep their numbers." />
      <DataView state={settings}>
        {(data) => (
          <div className="max-w-xl rounded-lg border border-line bg-white p-5">
            <Form onSubmit={save} submitLabel="Save settings">
              <FieldRow>
                <TextField label="Margin (%)" name="marginPercent" type="number" min={0} max={100} step={0.01} defaultValue={data.marginPercent} required />
                <TextField label="GST (%)" name="gstPercent" type="number" min={0} max={100} step={0.01} defaultValue={data.gstPercent} required />
              </FieldRow>
              <p role="status" className="text-sm text-lagoon">
                {isSaved && "Settings saved."}
              </p>
            </Form>
          </div>
        )}
      </DataView>
    </>
  );
}
