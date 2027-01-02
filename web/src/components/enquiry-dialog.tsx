"use client";

import { ChevronDown, MapPin, Megaphone, Phone, UserPlus, UserRound } from "lucide-react";
import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextArea, TextField } from "@/components/form";
import { FormSection } from "@/components/form-section";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import { numberOrNull, textOrNull } from "@/lib/form-data";
import { sourceIcons } from "@/lib/icons";
import { sources, type Customer, type Enquiry, type EnquiryDetails, type Person, type Source } from "@/lib/types";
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

function SourceChoice({ value, hasTitle }: { value?: Source; hasTitle: boolean }) {
  return (
    <fieldset>
      <legend className={hasTitle ? "mb-1.5 text-sm font-medium" : "sr-only"}>How did they find us?</legend>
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
  const me = useUser();
  const { isAdmin } = me;
  const isNewPerson = !enquiry && !customer;
  const people = useApi<Person[]>(isAdmin && !enquiry ? "/enquiries/people" : null);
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
    if (enquiry) {
      onSaved(await api<Enquiry>(`/enquiries/${enquiry.id}`, { method: "PATCH", body: details }));
      return;
    }
    const person = customer
      ? { name: customer.name, phone: customer.phone }
      : { name: data.get("customer.name"), phone: data.get("customer.phone"), email: textOrNull(data, "customer.email") };
    // Only an admin chooses. For sales the field is not there, and the API gives them their own enquiry.
    const assignedTo = textOrNull(data, "assignedTo");
    onSaved(await api<Enquiry>("/enquiries", { method: "POST", body: { ...details, assignedTo, customer: person } }));
  }

  return (
    <FormDialog title={title} submitLabel="Save" onSubmit={save} onClose={onClose}>
      <FormSection title={isNewPerson ? "Who is it?" : "How did they find us?"} icon={isNewPerson ? UserRound : Megaphone}>
        {isNewPerson && (
          <FieldRow>
            <TextField label="Customer name" name="customer.name" autoComplete="off" required />
            <TextField label="Phone number" name="customer.phone" type="tel" autoComplete="off" placeholder="98611 51591" required />
          </FieldRow>
        )}
        <SourceChoice value={enquiry?.source} hasTitle={isNewPerson} />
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

      {/* Later, an admin changes this with one press on the page of the enquiry */}
      {isAdmin && !enquiry && (
        <FormSection title="Who looks after them?" icon={UserPlus}>
          <SelectField label="Person" name="assignedTo" defaultValue="" disabled={!people.data} hint={people.error}>
            <option value="">I will choose later</option>
            {people.data?.map((person) => (
              <option key={person.id} value={person.id}>
                {person.id === me.id ? `${person.name} (you)` : person.name}, {plural(person.openLeads, "open enquiry")}
              </option>
            ))}
          </SelectField>
        </FormSection>
      )}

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
            {isNewPerson && <TextField label="Email" name="customer.email" type="email" autoComplete="off" />}
          </FieldRow>
        </div>
      </details>
    </FormDialog>
  );
}
