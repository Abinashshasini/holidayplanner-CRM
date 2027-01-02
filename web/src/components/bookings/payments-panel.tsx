"use client";

import { IndianRupee, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog } from "@/components/dialog";
import { DeleteButton } from "@/components/list";
import { Panel } from "@/components/panel";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { formatDate, formatRupees } from "@/lib/format";
import { paymentMethods, type Booking, type Payment } from "@/lib/types";

const Amount = ({ label, amount, isStrong = false }: { label: string; amount: number; isStrong?: boolean }) => (
  <div className={`rounded-box px-4 py-3 ${isStrong ? "bg-ink text-white" : "bg-band"}`}>
    <dt className={`text-sm ${isStrong ? "text-white/80" : "text-muted"}`}>{label}</dt>
    <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{formatRupees(amount)}</dd>
  </div>
);

type Props = { booking: Booking; isOpen: boolean; onAdd: () => void; reload: () => void };

export function PaymentsPanel({ booking, isOpen, onAdd, reload }: Props) {
  const { isAdmin } = useUser();
  const [removing, setRemoving] = useState<Payment>();
  const balance = booking.total - booking.paid;

  return (
    <Panel
      title="Payments"
      icon={IndianRupee}
      action={
        isOpen &&
        balance > 0 && (
          <Button onClick={onAdd}>
            <Plus aria-hidden className="size-4" /> Add payment
          </Button>
        )
      }
    >
      <dl className="grid gap-3 sm:grid-cols-3">
        <Amount label="The trip, with GST" amount={booking.total} />
        <Amount label="Received" amount={booking.paid} />
        {/* A cheaper trip after the payment: then the customer gets money back */}
        <Amount label={balance < 0 ? "To give back" : "Balance"} amount={Math.abs(balance)} isStrong />
      </dl>
      {booking.payments.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {booking.payments.map((payment) => (
            <li key={payment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <span>
                <span className="font-medium tabular-nums">{formatRupees(payment.amount)}</span> by{" "}
                {payment.method === "upi" ? "UPI" : paymentMethods[payment.method].toLowerCase()} on {formatDate(payment.paidOn)}
                <span className="block text-sm text-muted">
                  Written down by {payment.receivedByName}
                  {payment.reference && `. Payment number ${payment.reference}`}
                </span>
              </span>
              {isAdmin && isOpen && <DeleteButton name={formatRupees(payment.amount)} onClick={() => setRemoving(payment)} />}
            </li>
          ))}
        </ul>
      )}
      {!isAdmin && booking.payments.length > 0 && (
        <p className="mt-2 text-sm text-muted">Is a payment wrong? Ask your admin to delete it.</p>
      )}
      {removing && (
        <DeleteDialog
          title={`Delete the payment of ${formatRupees(removing.amount)}?`}
          message="Do this only when it was written down by mistake. The balance goes up again."
          onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            await api(`/bookings/${booking.id}/payments/${removing.id}`, { method: "DELETE" });
            setRemoving(undefined);
            reload();
          }}
        />
      )}
    </Panel>
  );
}
