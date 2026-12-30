"use client";

import { ChevronDown, MapPin, Phone, UserRound } from "lucide-react";
import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextArea, TextField } from "@/components/form";
import { FormSection } from "@/components/form-section";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { numberOrNull, textOrNull } from "@/lib/form-data";
import { sourceIcons } from "@/lib/icons";
import { sources, type Customer, type Enquiry, type EnquiryDetails, type Source, type User } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ChildAges } from "./child-ages";
import { Stepper } from "./quote-builder/stepper";
import { WhenPicker } from "./when-picker";

type Props = {
  title: string;
  enquiry?: EnquiryDetails; // left out when adding a new one
  customer?: Customer; // already known when adding from a customer's page
  onSaved: (enquiry: Enquiry) => void;
  onClose: () => void;
};

function SourceChoice({ value }: { value?: Source }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">How did they find us?</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(sources) as Source[]).map((source) => {
          const Icon = sourceIcons[source];
          return (
            <label
              key={source}
              className="relative flex h-11 cursor-pointer items-center gap-2 rounded-full border border-field bg-white px-4 text-sm font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-mist"
            >
              <input type="radio" name="source" value={source} defaultChecked={value === source} required className="sr-only" />
              <Icon aria-hidden className="size-4" strokeWidth={1.75} />
              {sources[source]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function EnquiryDialog({ title, enquiry, customer, onSaved, onClose }: Props) {
  const { isAdmin } = useUser();
  const users = useApi<User[]>(isAdmin ? "/users" : null);
  const [adults, setAdults] = useState(enquiry?.adults ?? 2);
  const [childrenAges, setChildrenAges] = useState(enquiry?.childrenAges ?? []);
  const [nights, setNights] = useState(enquiry?.nights ?? 0); // 0 means they do not know yet
  const [nextCall, setNextCall] = useState(enquiry?.nextFollowUpAt ?? null);

  async function save(data: FormData) {
    const details = {
      source: data.get("source"),
      destination: textOrNull(data, "destination"),
      startDate: textOrNull(data, "startDate"),
      nights: nights || null,
      adults,
      childrenAges,
      note: textOrNull(data, "note"),
      nextFollowUpAt: nextCall,
      fromCity: textOrNull(data, "fromCity"),
      hotelStars: numberOrNull(data, "hotelStars"),
      budget: numberOrNull(data, "budget"),
    };
    const chosen = textOrNull(data, "assignedTo");
    // Only an admin may send this, and only when it changed
    const assignee = isAdmin && users.data && chosen !== (enquiry?.assignedTo ?? null) ? { assignedTo: chosen } : {};

    if (enquiry) {
      onSaved(await api<Enquiry>(`/enquiries/${enquiry.id}`, { method: "PATCH", body: { ...details, ...assignee } }));
      return;
    }
    const person = customer
      ? { name: customer.name, phone: customer.phone }
      : { name: data.get("customer.name"), phone: data.get("customer.phone"), email: textOrNull(data, "customer.email") };
    onSaved(await api<Enquiry>("/enquiries", { method: "POST", body: { ...details, ...assignee, customer: person } }));
  }

  return (
    <FormDialog title={title} submitLabel="Save" onSubmit={save} onClose={onClose}>
      <FormSection title="Who is it?" icon={UserRound}>
        {!enquiry && !customer && (
          <FieldRow>
            <TextField label="Customer name" name="customer.name" autoComplete="off" required />
            <TextField label="Phone number" name="customer.phone" type="tel" autoComplete="off" placeholder="98611 51591" required />
          </FieldRow>
        )}
        <SourceChoice value={enquiry?.source} />
      </FormSection>

      <FormSection title="What trip do they want?" icon={MapPin}>
        <FieldRow>
          <TextField label="Where to" name="destination" placeholder="Puri and Konark" defaultValue={enquiry?.destination ?? ""} />
          <TextField label="Start date" name="startDate" type="date" defaultValue={enquiry?.startDate ?? ""} />
        </FieldRow>
        <div className="flex flex-wrap gap-6">
          <Stepper label="Nights" value={nights} max={30} onChange={setNights} hint="Leave 0 if they do not know" />
          <Stepper label="Adults" value={adults} min={1} onChange={setAdults} />
        </div>
        <ChildAges ages={childrenAges} onChange={setChildrenAges} />
        <TextArea
          label="Anything to remember"
          name="note"
          rows={2}
          placeholder="Wants a hotel near the beach"
          defaultValue={enquiry?.note ?? ""}
        />
      </FormSection>

      <FormSection title="When will you call them?" icon={Phone}>
        <WhenPicker value={nextCall} onChange={setNextCall} />
      </FormSection>

      {/* Closed at first, so the form looks short. Nothing in here is needed. */}
      <details className="group rounded-box bg-band">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span>
            More details <span className="text-muted">(only if you know them)</span>
          </span>
          <ChevronDown aria-hidden className="size-5 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 px-5 pb-5">
          <FieldRow>
            <TextField label="Travelling from" name="fromCity" defaultValue={enquiry?.fromCity ?? ""} />
            <TextField label="Budget (₹)" name="budget" type="number" min={1} defaultValue={enquiry?.budget ?? ""} />
            <SelectField label="Hotel type" name="hotelStars" defaultValue={enquiry?.hotelStars ?? ""}>
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} star
                </option>
              ))}
            </SelectField>
            {!enquiry && !customer && <TextField label="Email" name="customer.email" type="email" autoComplete="off" />}
            {/* The key resets the box once the users arrive, so the right person is selected */}
            {isAdmin && (
              <SelectField
                key={users.data ? "ready" : "loading"}
                label="Who looks after them"
                name="assignedTo"
                defaultValue={enquiry?.assignedTo ?? ""}
                disabled={!users.data}
                hint={users.error}
              >
                <option value="">Nobody yet</option>
                {users.data
                  ?.filter((user) => user.isActive || user.id === enquiry?.assignedTo)
                  .map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
              </SelectField>
            )}
          </FieldRow>
        </div>
      </details>
    </FormDialog>
  );
}
