"use client";

import { FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextArea, TextField } from "@/components/form";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { numberOrNull, textOrNull } from "@/lib/form-data";
import { toLocalInput } from "@/lib/format";
import { sources, statuses, type Customer, type EnquiryDetails, type User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type Props = {
  title: string;
  enquiry?: EnquiryDetails; // left out when adding a new one
  customer?: Customer; // already known when adding from a customer's page
  onSaved: () => void;
  onClose: () => void;
};

function readDetails(data: FormData) {
  const followUp = textOrNull(data, "nextFollowUpAt");
  const ages = textOrNull(data, "childrenAges");
  return {
    source: data.get("source"),
    fromCity: textOrNull(data, "fromCity"),
    destination: textOrNull(data, "destination"),
    startDate: textOrNull(data, "startDate"),
    nights: numberOrNull(data, "nights"),
    adults: numberOrNull(data, "adults") ?? 1,
    childrenAges: ages ? ages.split(",").filter((age) => age.trim()).map(Number) : [],
    hotelStars: numberOrNull(data, "hotelStars"),
    budget: numberOrNull(data, "budget"),
    note: textOrNull(data, "note"),
    // The box holds local time. toISOString() turns it into an exact moment for the API.
    nextFollowUpAt: followUp && new Date(followUp).toISOString(),
  };
}

export function EnquiryDialog({ title, enquiry, customer, onSaved, onClose }: Props) {
  const { isAdmin } = useUser();
  const users = useApi<User[]>(isAdmin ? "/users" : null);

  async function save(data: FormData) {
    const details = readDetails(data);
    const chosen = textOrNull(data, "assignedTo");
    // Only an admin may send this, and only when it changed
    const assignee = isAdmin && users.data && chosen !== (enquiry?.assignedTo ?? null) ? { assignedTo: chosen } : {};

    if (enquiry) {
      const body = { ...details, ...assignee, status: data.get("status") };
      await api(`/enquiries/${enquiry.id}`, { method: "PATCH", body });
    } else {
      const person = customer
        ? { name: customer.name, phone: customer.phone }
        : { name: data.get("customer.name"), phone: data.get("customer.phone"), email: textOrNull(data, "customer.email") };
      await api("/enquiries", { method: "POST", body: { ...details, ...assignee, customer: person } });
    }
    onSaved();
  }

  return (
    <FormDialog title={title} submitLabel="Save enquiry" onSubmit={save} onClose={onClose}>
      {!enquiry && !customer && (
        <>
          <FieldRow>
            <TextField label="Customer name" name="customer.name" required />
            <TextField label="Phone" name="customer.phone" type="tel" required />
          </FieldRow>
          <TextField
            label="Email"
            name="customer.email"
            type="email"
            hint="If this phone number is already saved, the enquiry goes to that customer and their details stay the same."
          />
        </>
      )}
      <FieldRow>
        <SelectField label="Source" name="source" defaultValue={enquiry?.source ?? ""} required>
          <option value="">Where did they come from?</option>
          {Object.entries(sources).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        {enquiry && (
          <SelectField label="Status" name="status" defaultValue={enquiry.status}>
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        )}
      </FieldRow>
      <FieldRow>
        <TextField label="Travelling from" name="fromCity" defaultValue={enquiry?.fromCity ?? ""} />
        <TextField label="Destination" name="destination" defaultValue={enquiry?.destination ?? ""} />
        <TextField label="Start date" name="startDate" type="date" defaultValue={enquiry?.startDate ?? ""} />
        <TextField label="Nights" name="nights" type="number" min={1} defaultValue={enquiry?.nights ?? ""} />
        <TextField label="Adults" name="adults" type="number" min={1} defaultValue={enquiry?.adults ?? 1} required />
        <TextField
          label="Children's ages"
          name="childrenAges"
          defaultValue={enquiry?.childrenAges.join(", ")}
          placeholder="5, 12"
          hint="0 to 17, with commas between"
        />
        <SelectField label="Hotel stars" name="hotelStars" defaultValue={enquiry?.hotelStars ?? ""}>
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </SelectField>
        <TextField label="Budget (₹)" name="budget" type="number" min={1} defaultValue={enquiry?.budget ?? ""} />
      </FieldRow>
      <FieldRow>
        <TextField
          label="Next follow-up"
          name="nextFollowUpAt"
          type="datetime-local"
          defaultValue={enquiry?.nextFollowUpAt ? toLocalInput(enquiry.nextFollowUpAt) : ""}
        />
        {/* The key resets the box once the users arrive, so the right person is selected */}
        {isAdmin && (
          <SelectField
            key={users.data ? "ready" : "loading"}
            label="Assigned to"
            name="assignedTo"
            defaultValue={enquiry?.assignedTo ?? ""}
            disabled={!users.data}
            hint={users.error}
          >
            <option value="">Nobody</option>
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
      <TextArea label="Note" name="note" defaultValue={enquiry?.note ?? ""} />
    </FormDialog>
  );
}
