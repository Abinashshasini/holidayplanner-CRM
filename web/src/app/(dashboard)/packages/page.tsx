"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { DeleteDialog, FormDialog } from "@/components/dialog";
import { TextField } from "@/components/form";
import { DataView, DeleteButton, EditButton, PageHeader } from "@/components/list";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { packageSummary } from "@/lib/packages";
import type { TripPackage } from "@/lib/types";
import { useApi } from "@/lib/use-api";

// Every day of a package, to read only. To change it: make a quote with it, change that, and save it again.
const Days = ({ plan }: Pick<TripPackage, "plan">) => (
  <ol className="grid gap-x-8 gap-y-5 px-5 pb-6 sm:pl-13 lg:grid-cols-2">
    {plan.days.map((day, i) => (
      <li key={i}>
        <h3 className="font-medium">
          Day {i + 1}. {day.title}
        </h3>
        {day.description && <p className="text-sm text-muted">{day.description}</p>}
        <ul className="mt-1 text-sm text-muted">
          {day.steps.map((step, n) => (
            <li key={n} className={step.kind === "place" ? "text-ink" : ""}>
              {step.time && `${formatTime(step.time)}, `}
              {step.text}
            </li>
          ))}
        </ul>
      </li>
    ))}
  </ol>
);

export default function PackagesPage() {
  const { isAdmin } = useUser();
  const toast = useToast();
  const packages = useApi<TripPackage[]>("/packages");
  const [openId, setOpenId] = useState<string>();
  const [renaming, setRenaming] = useState<TripPackage>();
  const [deleting, setDeleting] = useState<TripPackage>();

  async function rename(data: FormData) {
    await api(`/packages/${renaming?.id}`, { method: "PATCH", body: { title: data.get("title") } });
    setRenaming(undefined);
    packages.reload();
    toast("Saved");
  }

  async function remove() {
    await api(`/packages/${deleting?.id}`, { method: "DELETE" });
    setDeleting(undefined);
    packages.reload();
    toast(`${deleting?.title} is deleted`);
  }

  return (
    <>
      <PageHeader
        title="Packages"
        description="Whole trips to start a quote with. To add one, open a quote you like and press Save as a package."
      />
      <DataView
        state={packages}
        isEmpty={(rows) => rows.length === 0}
        empty="No packages yet. Open a good quote and press Save as a package."
      >
        {(rows) => (
          <ul className="divide-y divide-line rounded-box bg-white shadow-card">
            {rows.map((item) => {
              const isOpen = openId === item.id;
              return (
                <li key={item.id}>
                  <div className="flex items-center gap-2 pr-3">
                    <h2 className="min-w-0 flex-1">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenId(isOpen ? undefined : item.id)}
                        className="flex w-full items-center gap-3 rounded-box px-5 py-4 text-left hover:bg-band"
                      >
                        <ChevronRight
                          aria-hidden
                          className={`size-5 shrink-0 text-primary transition-transform ${isOpen ? "rotate-90" : ""}`}
                        />
                        <span>
                          <span className="block font-medium">{item.title}</span>
                          <span className="block text-sm text-muted">{packageSummary(item.plan)}</span>
                        </span>
                      </button>
                    </h2>
                    {isAdmin && (
                      <>
                        <EditButton name={item.title} onClick={() => setRenaming(item)} />
                        <DeleteButton name={item.title} onClick={() => setDeleting(item)} />
                      </>
                    )}
                  </div>
                  {isOpen && <Days plan={item.plan} />}
                </li>
              );
            })}
          </ul>
        )}
      </DataView>

      {renaming && (
        <FormDialog title="Change the name" submitLabel="Save" onSubmit={rename} onClose={() => setRenaming(undefined)}>
          <TextField label="Name of the package" name="title" defaultValue={renaming.title} maxLength={120} required />
        </FormDialog>
      )}
      {deleting && (
        <DeleteDialog
          title="Delete this package?"
          message={`${deleting.title}. Quotes that were made with it stay the same.`}
          onConfirm={remove}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
