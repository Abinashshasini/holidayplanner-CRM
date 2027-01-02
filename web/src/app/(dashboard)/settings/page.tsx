"use client";

import { Building2, FileText, IndianRupee, QrCode, TicketCheck } from "lucide-react";
import { Form, FieldRow, TextArea, TextField } from "@/components/form";
import { DataView, PageHeader } from "@/components/list";
import { Panel } from "@/components/panel";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { numberOrNull } from "@/lib/form-data";
import type { QuoteDocument, Settings } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const sections = [
  ["prices", "Prices"],
  ["company", "Company details"],
  ["texts", "Quote texts"],
  ["payment", "How customers pay"],
  ["papers", "Booking papers"],
] as const;

const numberFields = [
  "marginPercent",
  "gstPercent",
  "maxDiscountPercent",
  "quoteValidDays",
  "advancePercent",
  "nextBookingNumber",
] as const;

const companyFields: [name: Exclude<keyof QuoteDocument, "advancePercent">, label: string][] = [
  ["companyPhone", "Phone"],
  ["companyEmail", "Email"],
  ["companyWebsite", "Website"],
  ["gstin", "GSTIN"],
];

const listFields: [name: Exclude<keyof QuoteDocument, "advancePercent">, label: string, hint?: string][] = [
  ["inclusions", "Included in the price"],
  ["exclusions", "Not included"],
  ["travelNotes", "Good to know"],
  ["cancellationPolicy", "Cancellation charges", 'Write "30 days before arrival: 45%" and the quote shows it as a table.'],
  ["contactNumbers", "Other phone numbers", 'One on each line, like "Travel desk: +91 75389 31389".'],
];

export default function SettingsPage() {
  const { isAdmin } = useUser();
  const settings = useApi<Settings>(isAdmin ? "/settings" : null);
  const toast = useToast();

  if (!isAdmin) return <PageHeader title="Settings" description="Only an admin can open this page." />;

  async function save(data: FormData) {
    const texts = [...companyFields, ...listFields].map(([name]) => [name, String(data.get(name) ?? "")]);
    await api("/settings", {
      method: "PATCH",
      body: {
        ...Object.fromEntries(numberFields.map((name) => [name, numberOrNull(data, name)])),
        ...Object.fromEntries(texts),
        companyAddress: String(data.get("companyAddress") ?? ""),
        upiId: String(data.get("upiId") ?? ""),
        paymentDetails: String(data.get("paymentDetails") ?? ""),
        bookingNotes: String(data.get("bookingNotes") ?? ""),
        voucherNotes: String(data.get("voucherNotes") ?? ""),
      },
    });
    toast("Settings saved");
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Changes apply to new quotes, and to drafts when you save them again. Quotes already sent keep their numbers."
      />
      <nav aria-label="Parts of this page" className="mb-5 flex flex-wrap gap-2">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="inline-flex min-h-10 items-center rounded-box bg-white px-4 text-sm font-medium shadow-card hover:ring-1 hover:ring-ink"
          >
            {label}
          </a>
        ))}
      </nav>
      <DataView state={settings}>
        {(data) => (
          <Form onSubmit={save} submitLabel="Save settings" footer="page">
            <Panel id="prices" title="Prices" icon={IndianRupee} hint="Each hotel also has its own margin in rupees, which is added first.">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <TextField
                  label="Our margin (%)"
                  name="marginPercent"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  defaultValue={data.marginPercent}
                  hint="Added to hotels and vehicle together"
                  required
                />
                <TextField
                  label="GST (%)"
                  name="gstPercent"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  defaultValue={data.gstPercent}
                  hint="Shown inside the price"
                  required
                />
                <TextField
                  label="Biggest discount by sales (%)"
                  name="maxDiscountPercent"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  defaultValue={data.maxDiscountPercent}
                  hint="Of the price before rounding up"
                  required
                />
                <TextField
                  label="Quote is valid for (days)"
                  name="quoteValidDays"
                  type="number"
                  min={1}
                  max={90}
                  defaultValue={data.quoteValidDays}
                  required
                />
              </div>
            </Panel>
            <Panel id="company" title="Company details" icon={Building2} hint="Printed on every quote.">
              <div className="space-y-4">
                <TextField label="Address" name="companyAddress" defaultValue={data.companyAddress} />
                <FieldRow>
                  {companyFields.map(([name, label]) => (
                    <TextField key={name} label={label} name={name} defaultValue={data[name]} />
                  ))}
                </FieldRow>
              </div>
            </Panel>
            <Panel
              id="texts"
              title="Quote texts"
              icon={FileText}
              hint="Write one point on each line. An empty box is left out of the quote."
            >
              <div className="grid gap-4 lg:grid-cols-2">
                {listFields.map(([name, label, hint]) => (
                  <TextArea key={name} label={label} name={name} rows={7} defaultValue={data[name]} hint={hint} />
                ))}
              </div>
            </Panel>
            <Panel
              id="payment"
              title="How customers pay"
              icon={QrCode}
              hint="Shown at the end of the quote, where the customer reads how to book."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Pay this much to confirm (%)"
                  name="advancePercent"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={data.advancePercent}
                  hint="The quote shows it in rupees too. 0 leaves it out."
                  required
                />
                <TextField
                  label="UPI ID"
                  name="upiId"
                  placeholder="name@bank"
                  defaultValue={data.upiId}
                  hint="The quote makes a QR code from it. Scan it once yourself before you send a quote."
                />
                <div className="sm:col-span-2">
                  <TextArea
                    label="Bank details"
                    name="paymentDetails"
                    rows={5}
                    defaultValue={data.paymentDetails}
                    hint='One on each line, like "Account number: 1234". Check every digit: customers send money here.'
                  />
                </div>
              </div>
            </Panel>
            <Panel id="papers" title="Booking papers" icon={TicketCheck} hint="For the booking confirmation and the hotel voucher.">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Next booking number"
                  name="nextBookingNumber"
                  type="number"
                  min={1}
                  defaultValue={data.nextBookingNumber}
                  hint="33 is printed as HP/26/033. Go on after the last number you wrote by hand."
                  required
                />
                <div className="hidden sm:block" />
                <TextArea label="Notes on the confirmation" name="bookingNotes" rows={6} defaultValue={data.bookingNotes} />
                <TextArea label="Notes on the hotel voucher" name="voucherNotes" rows={6} defaultValue={data.voucherNotes} />
              </div>
            </Panel>
          </Form>
        )}
      </DataView>
    </>
  );
}
