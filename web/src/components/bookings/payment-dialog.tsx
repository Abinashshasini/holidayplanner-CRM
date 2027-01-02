"use client";

import { useState } from "react";
import { FormDialog } from "@/components/dialog";
import { FieldRow, SelectField, TextField } from "@/components/form";
import { api } from "@/lib/api";
import { formatRupees } from "@/lib/format";
import { paymentMethods, type Booking } from "@/lib/types";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function PaymentDialog({ booking, onSaved, onClose }: { booking: Booking; onSaved: () => void; onClose: () => void }) {
  const balance = booking.total - booking.paid;
  const { advancePercent = 0 } = booking.document;
  const advance = Math.round((booking.total * advancePercent) / 100);
  const isFirst = booking.paid === 0 && advance > 0 && advance < balance;
  const [amount, setAmount] = useState(String(isFirst ? advance : balance));

  // The usual amounts are one tap away
  const choices = [...(isFirst ? [{ label: `Advance, ${advancePercent}%`, value: advance }] : []), { label: "Everything", value: balance }];

  async function save(data: FormData) {
    await api(`/bookings/${booking.id}/payments`, {
      method: "POST",
      body: {
        amount: Number(amount),
        method: data.get("method"),
        paidOn: data.get("paidOn"),
        reference: String(data.get("reference") ?? ""),
      },
    });
    onSaved();
    onClose();
  }

  return (
    <FormDialog title="Write down a payment" submitLabel="Save payment" onSubmit={save} onClose={onClose}>
      <p className="text-muted">
        {booking.paid > 0 ? "Still to pay" : "The trip costs"} <strong className="font-semibold text-ink">{formatRupees(balance)}</strong>.
      </p>
      <div role="group" aria-label="Usual amounts" className="flex flex-wrap gap-2">
        {choices.map(({ label, value }) => (
          <button
            key={label}
            type="button"
            aria-pressed={Number(amount) === value}
            onClick={() => setAmount(String(value))}
            className={`min-h-11 rounded-box border px-4 text-left font-medium transition-colors ${Number(amount) === value ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink hover:bg-band"}`}
          >
            {label}: <span className="tabular-nums">{formatRupees(value)}</span>
          </button>
        ))}
      </div>
      <TextField
        label="How much did they pay? (₹)"
        name="amount"
        inputMode="numeric"
        value={amount}
        onChange={(event) => setAmount(event.target.value.replace(/\D/g, "").slice(0, 9))}
        required
      />
      <FieldRow>
        <SelectField label="How did they pay?" name="method" defaultValue="upi">
          {Object.entries(paymentMethods).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField label="On which day?" name="paidOn" type="date" defaultValue={today()} max={today()} required />
      </FieldRow>
      <TextField
        label="Payment number"
        name="reference"
        maxLength={100}
        hint="Not needed. The UTR or receipt number helps to find the payment later."
      />
    </FormDialog>
  );
}
