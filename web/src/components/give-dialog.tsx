"use client";

import { Check, ChevronRight, UserRound } from "lucide-react";
import { useState } from "react";
import { plural } from "@/lib/format";
import { giveEnquiries } from "@/lib/sharing";
import type { Customer, Enquiry, EnquiryDetails, Person } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Avatar } from "./avatar";
import { Dialog } from "./dialog";
import { useInbox } from "./inbox";
import { DataView } from "./list";
import { useToast } from "./toast";
import { useUser } from "./user-context";

type GiveProps = { enquiries: Enquiry[]; onChanged: () => void };

// Gives the enquiries, tells the user, and offers Undo. Also used without the window, for "I will do it".
export function useGive({ enquiries, onChanged }: GiveProps) {
  const toast = useToast();
  const inbox = useInbox();

  function refresh() {
    onChanged();
    inbox.refresh();
  }

  return async function give(person: Pick<Person, "id" | "name"> | null) {
    const undo = await giveEnquiries(enquiries, person?.id ?? null);
    refresh();
    const what = enquiries.length === 1 ? enquiries[0].customerName : plural(enquiries.length, "enquiry");
    toast(person ? `${what} given to ${person.name}` : `${what}: nobody has it now`, () =>
      undo().then(refresh, () => toast("Could not undo. Please give it again.")),
    );
  };
}

const row = "flex min-h-16 w-full items-center gap-4 rounded-box px-3 py-2 text-left hover:bg-band disabled:opacity-50";

// One press on a name, and it is done
export function GiveDialog({ enquiries, onChanged, onClose }: GiveProps & { onClose: () => void }) {
  const me = useUser();
  const give = useGive({ enquiries, onChanged });
  const people = useApi<Person[]>("/enquiries/people");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [only] = enquiries.length === 1 ? enquiries : [];

  // The same customer can already talk with someone. Then a second person should not call them too.
  const customer = useApi<Customer & { enquiries: EnquiryDetails[] }>(only ? `/customers/${only.customerId}` : null);
  const knows = (person: Person) => customer.data?.enquiries.some((other) => other.id !== only?.id && other.assignedTo === person.id);

  async function choose(person: Person | null) {
    setIsSaving(true);
    setError(undefined);
    try {
      await give(person);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setIsSaving(false);
    }
  }

  return (
    <Dialog title={only ? `Who looks after ${only.customerName}?` : `Who gets these ${enquiries.length} enquiries?`} onClose={onClose}>
      {error && (
        <p role="alert" className="mb-4 rounded-box bg-danger-soft px-4 py-3 font-medium text-danger">
          {error}
        </p>
      )}
      <DataView state={people}>
        {(rows) => (
          <ul className="-mx-3 -my-2">
            {rows.map((person) => {
              const hasIt = only?.assignedTo === person.id;
              return (
                <li key={person.id}>
                  <button type="button" disabled={isSaving || hasIt} onClick={() => choose(person)} className={row}>
                    <Avatar name={person.name} size="size-11 text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {person.name} {person.id === me.id && <span className="font-normal text-muted">(you)</span>}
                      </span>
                      <span className="block text-sm text-muted">
                        {person.openLeads === 0 ? "No open enquiries" : plural(person.openLeads, "open enquiry")}
                        {knows(person) && <span className="font-medium text-primary-dark">, already knows this customer</span>}
                      </span>
                    </span>
                    {hasIt ? (
                      <span className="flex items-center gap-1.5 text-sm">
                        <Check aria-hidden className="size-4" /> Has it now
                      </span>
                    ) : (
                      <ChevronRight aria-hidden className="size-5 text-muted" />
                    )}
                  </button>
                </li>
              );
            })}
            {only?.assignedTo && (
              <li className="mt-2 border-t border-line pt-2">
                <button type="button" disabled={isSaving} onClick={() => choose(null)} className={row}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-field">
                    <UserRound aria-hidden className="size-5 text-muted" strokeWidth={1.75} />
                  </span>
                  <span>
                    <span className="block font-medium">Take it back</span>
                    <span className="block text-sm text-muted">It waits until you give it to someone</span>
                  </span>
                </button>
              </li>
            )}
          </ul>
        )}
      </DataView>
    </Dialog>
  );
}
