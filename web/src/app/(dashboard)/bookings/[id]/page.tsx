"use client";

import { Car, CircleCheck, FileCheck, IndianRupee, MessageCircle, Pencil, Ticket } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { BookingTag } from "@/components/bookings/booking-tag";
import { DriverDialog } from "@/components/bookings/driver-dialog";
import { DriverMessageDialog } from "@/components/bookings/driver-message-dialog";
import { DriversPanel } from "@/components/bookings/drivers-panel";
import { HotelsPanel } from "@/components/bookings/hotels-panel";
import { PaperDialog } from "@/components/bookings/paper-dialog";
import { PaymentDialog } from "@/components/bookings/payment-dialog";
import { PaymentsPanel } from "@/components/bookings/payments-panel";
import { StayDialog } from "@/components/bookings/stay-dialog";
import { Button, ButtonLink } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { Dialog, FormDialog } from "@/components/dialog";
import { TextField } from "@/components/form";
import { DataView } from "@/components/list";
import { NextStep } from "@/components/next-step";
import { Panel } from "@/components/panel";
import { RouteStrip } from "@/components/route-strip";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api";
import { bookingNumber, bookingStep, progressOf } from "@/lib/booking";
import {
  formatDate,
  formatPhone,
  formatRupees,
  formatWhen,
  plural,
  quoteNumber,
  roomText,
  timeAndPlace,
  travellers,
  whatsAppLink,
} from "@/lib/format";
import type { Booking, BookingDriver, BookingStay, Quote } from "@/lib/types";
import { useApi } from "@/lib/use-api";

// One window can be open at a time
type Window =
  | { type: "payment" }
  | { type: "confirmation" }
  | { type: "voucher"; stay: BookingStay }
  | { type: "stay"; stay: BookingStay; isAnswer: boolean }
  | { type: "driver"; driver?: BookingDriver }
  | { type: "trip plan"; driver: BookingDriver }
  | { type: "name" }
  | { type: "cancel" };

// Looks at how far the booking is, and shows the one thing to do now
function WhatNow({ booking, open }: { booking: Booking; open: (window: Window) => void }) {
  const name = booking.customerName.split(" ")[0];
  const step = bookingStep(progressOf(booking));
  const toAsk = booking.stays.find((stay) => !stay.confirmedAt);
  const toSend = booking.stays.find((stay) => stay.confirmedAt && !stay.voucherSentAt);

  if (step === "cancelled") {
    return (
      <NextStep title="This booking is cancelled" actions={<ButtonLink href={`/quotes/${booking.quoteId}`}>Open the quote</ButtonLink>}>
        Tell the hotels that the guests do not come.
        {booking.paid > 0 && ` ${name} paid ${formatRupees(booking.paid)}. Look at the cancellation charges before you give money back.`}
      </NextStep>
    );
  }
  if (step === "payment") {
    return (
      <NextStep
        title={`Did ${name} pay?`}
        actions={
          <Button variant="primary" onClick={() => open({ type: "payment" })}>
            <IndianRupee aria-hidden className="size-4" /> Write down the payment
          </Button>
        }
      >
        Check your bank or UPI app first. When the money is there, write it down here.
      </NextStep>
    );
  }
  if (step === "confirmation") {
    return (
      <NextStep
        title={`Send ${name} the booking confirmation`}
        actions={
          <Button variant="primary" onClick={() => open({ type: "confirmation" })}>
            <FileCheck aria-hidden className="size-4" /> Open the confirmation
          </Button>
        }
      >
        It is ready. It shows the hotels, what they paid and what is still open.
      </NextStep>
    );
  }
  if (step === "hotels" && toAsk) {
    return (
      <NextStep
        title={`Ask ${toAsk.hotel} for the rooms`}
        actions={
          <>
            <Button variant="primary" onClick={() => open({ type: "stay", stay: toAsk, isAnswer: true })}>
              <CircleCheck aria-hidden className="size-4" /> The hotel said yes
            </Button>
            <Button onClick={() => open({ type: "stay", stay: toAsk, isAnswer: false })}>It is full, choose another hotel</Button>
          </>
        }
      >
        {toAsk.phone && (
          <a href={`tel:${toAsk.phone}`} className="block text-2xl text-ink">
            {formatPhone(toAsk.phone)}
          </a>
        )}
        {toAsk.city}, {formatDate(toAsk.checkIn)}
        {toAsk.checkIn === toAsk.checkOut ? " for a few hours" : ` to ${formatDate(toAsk.checkOut)}`}.{" "}
        {toAsk.roomLines.map(roomText).join(" and ")}.
      </NextStep>
    );
  }
  if (step === "vouchers" && toSend) {
    return (
      <NextStep
        title={`Send ${name} the voucher for ${toSend.hotel}`}
        actions={
          <Button variant="primary" onClick={() => open({ type: "voucher", stay: toSend })}>
            <Ticket aria-hidden className="size-4" /> Open the voucher
          </Button>
        }
      >
        The guest shows it at the reception.
      </NextStep>
    );
  }
  if (step === "driver") {
    const driver = booking.drivers.find((item) => !item.sentAt);
    return (
      <NextStep
        title={driver ? `Send the trip plan to ${driver.name}` : "Who drives this trip?"}
        actions={
          <Button variant="primary" onClick={() => open(driver ? { type: "trip plan", driver } : { type: "driver" })}>
            <Car aria-hidden className="size-4" /> {driver ? "Open the trip plan" : "Add the driver"}
          </Button>
        }
      >
        {driver
          ? "The WhatsApp message is ready: the pickup, the hotels and every day."
          : `The trip starts on ${formatDate(booking.startDate)}. Add the driver, and the WhatsApp message is ready.`}
      </NextStep>
    );
  }
  if (step === "balance") {
    return (
      <NextStep
        title={`${formatRupees(booking.total - booking.paid)} is still open`}
        actions={
          <Button variant="primary" onClick={() => open({ type: "payment" })}>
            <IndianRupee aria-hidden className="size-4" /> Write down the payment
          </Button>
        }
      >
        All papers are sent. Ask {name} for the balance before the trip starts on {formatDate(booking.startDate)}.
      </NextStep>
    );
  }
  return (
    <section className="flex items-center gap-4 rounded-box bg-leaf-soft p-6 text-leaf-ink">
      <CircleCheck aria-hidden className="size-8 shrink-0" />
      <div>
        <h2 className="text-2xl leading-tight font-semibold">Everything is ready</h2>
        <p className="mt-1">
          The trip is paid, and {name} has all the papers. It starts on {formatDate(booking.startDate)}.
        </p>
      </div>
    </section>
  );
}

function BookingView({ booking, reload }: { booking: Booking; reload: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [shown, setShown] = useState<Window>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const close = () => setShown(undefined);

  const step = bookingStep(progressOf(booking));
  const isOpen = step !== "cancelled";

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const changeTrip = () =>
    run(async () => {
      const draft = await api<Quote>(`/quotes/${booking.quoteId}/versions`, { method: "POST" });
      router.push(`/quotes/${draft.id}/edit`);
    });

  const cancel = () =>
    run(async () => {
      await api(`/quotes/${booking.quoteId}/status`, { method: "POST", body: { status: "rejected" } });
      close();
      toast("The booking is cancelled");
      reload();
    });

  return (
    <>
      <BackLink href="/bookings">All bookings</BackLink>
      <section className="mb-5 rounded-box bg-white p-5 shadow-card sm:p-6">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-muted">{bookingNumber(booking)}</span>
              <BookingTag step={step} />
            </div>
            <h1 className="mt-3 text-3xl leading-tight text-balance">{booking.guestName}</h1>
            <p className="mt-2 text-muted">
              {booking.title}. {formatPhone(booking.customerPhone)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={whatsAppLink(booking.customerPhone)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-box border border-ink/15 bg-white px-5 text-sm font-medium hover:border-ink"
            >
              <MessageCircle aria-hidden className="size-4" /> WhatsApp
            </a>
            {isOpen && (
              <Button onClick={() => setShown({ type: "name" })}>
                <Pencil aria-hidden className="size-4" /> Change the name
              </Button>
            )}
          </div>
        </div>
        <RouteStrip stops={booking.stops} startDate={booking.startDate} />
      </section>

      {error && (
        <p role="alert" className="mb-5 rounded-box bg-danger-soft px-5 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <div className="space-y-5">
        <WhatNow booking={booking} open={setShown} />
        <PaymentsPanel booking={booking} isOpen={isOpen} onAdd={() => setShown({ type: "payment" })} reload={reload} />
        {isOpen && (
          <Panel
            title="Booking confirmation"
            icon={FileCheck}
            action={
              booking.paid > 0 && (
                <Button onClick={() => setShown({ type: "confirmation" })}>
                  <FileCheck aria-hidden className="size-4" /> Open confirmation
                </Button>
              )
            }
          >
            <p className="text-muted">
              {booking.paid === 0
                ? "It is ready after the first payment, because it says that you received the money."
                : booking.confirmationSentAt
                  ? `Sent ${formatWhen(booking.confirmationSentAt).toLowerCase()}.`
                  : "Not sent yet, or something changed after you sent it."}
            </p>
          </Panel>
        )}
        <HotelsPanel
          booking={booking}
          isOpen={isOpen}
          onChange={(stay, isAnswer) => setShown({ type: "stay", stay, isAnswer })}
          onVoucher={(stay) => setShown({ type: "voucher", stay })}
        />
        {isOpen && (booking.vehicle || booking.drivers.length > 0) && (
          <DriversPanel
            booking={booking}
            onAdd={() => setShown({ type: "driver" })}
            onEdit={(driver) => setShown({ type: "driver", driver })}
            onMessage={(driver) => setShown({ type: "trip plan", driver })}
            reload={reload}
          />
        )}
        <DetailList
          items={[
            ["Travellers", travellers(booking.adults, booking.childrenAges)],
            [
              "Vehicle",
              booking.vehicle
                ? `${booking.vehicle.count} x ${booking.vehicle.name}, ${plural(booking.vehicle.days, "day")}`
                : "Not included",
            ],
            ["Arrival", timeAndPlace(booking.arrivalTime, booking.arrival)],
            ["Departure", timeAndPlace(booking.departureTime, booking.departure)],
            [
              "Quote",
              <Link key="quote" href={`/quotes/${booking.quoteId}`} className="underline underline-offset-4">
                {quoteNumber({ number: booking.quoteNumber, version: booking.quoteVersion })}
              </Link>,
            ],
          ]}
        />
        {isOpen && (
          <div className="flex flex-wrap items-center gap-2.5 rounded-box bg-white p-5 shadow-card">
            <p className="mr-auto text-muted">Did the plan change?</p>
            <Button disabled={busy} onClick={changeTrip}>
              <Pencil aria-hidden className="size-4" /> Change the trip
            </Button>
            <Button disabled={busy} onClick={() => setShown({ type: "cancel" })}>
              Customer cancelled
            </Button>
          </div>
        )}
      </div>

      {shown?.type === "payment" && <PaymentDialog booking={booking} onSaved={reload} onClose={close} />}
      {shown?.type === "confirmation" && <PaperDialog booking={booking} onSent={reload} onClose={close} />}
      {shown?.type === "voucher" && <PaperDialog booking={booking} stay={shown.stay} onSent={reload} onClose={close} />}
      {shown?.type === "stay" && (
        <StayDialog bookingId={booking.id} stay={shown.stay} isAnswer={shown.isAnswer} onSaved={reload} onClose={close} />
      )}
      {shown?.type === "driver" && (
        <DriverDialog
          booking={booking}
          driver={shown.driver}
          onSaved={(saved) => {
            reload();
            // The next thing is always to send it, so the message opens by itself
            const driver = shown.driver ? saved.drivers.find((item) => item.id === shown.driver?.id) : saved.drivers.at(-1);
            setShown(driver && { type: "trip plan", driver });
          }}
          onClose={close}
        />
      )}
      {shown?.type === "trip plan" && <DriverMessageDialog booking={booking} driver={shown.driver} onSent={reload} onClose={close} />}
      {shown?.type === "name" && (
        <FormDialog
          title="Name on the papers"
          submitLabel="Save"
          onClose={close}
          onSubmit={async (data) => {
            await api(`/bookings/${booking.id}`, { method: "PATCH", body: { guestName: data.get("guestName") } });
            close();
            reload();
          }}
        >
          <TextField
            label="Guest name"
            name="guestName"
            defaultValue={booking.guestName}
            maxLength={100}
            required
            hint="Write it like on the photo ID. The hotel checks it."
          />
        </FormDialog>
      )}
      {shown?.type === "cancel" && (
        <Dialog title="Did the customer cancel?" onClose={close}>
          <p>
            The booking stops here, and nobody can change it any more. Tell the hotels{booking.drivers.length > 0 && " and the driver"} too.
            {booking.paid > 0 && ` ${formatRupees(booking.paid)} was paid, so look at the cancellation charges.`}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={close}>No, keep it</Button>
            <Button variant="danger" disabled={busy} onClick={cancel}>
              Yes, cancel the booking
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const booking = useApi<Booking>(`/bookings/${id}`);
  return <DataView state={booking}>{(data) => <BookingView booking={data} reload={booking.reload} />}</DataView>;
}
