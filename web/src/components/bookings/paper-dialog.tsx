"use client";

import { Download, ExternalLink, MessageCircle } from "lucide-react";
import { createElement, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { api } from "@/lib/api";
import { bookingNumber, voucherNumber } from "@/lib/booking";
import { hasIndianScript } from "@/lib/format";
import type { Booking, BookingStay } from "@/lib/types";
import { ATTACH_NOTICE, downloadPdf, sendPdf, usePdf } from "@/lib/use-pdf";

type PaperData = { booking: Booking; stay?: BookingStay }; // with a stay it is the voucher of that hotel

const load = async ({ booking, stay }: PaperData) =>
  stay
    ? createElement((await import("@/components/booking-pdf/voucher")).VoucherPdf, { booking, stay })
    : createElement((await import("@/components/booking-pdf/confirmation")).ConfirmationPdf, { booking });

type Props = PaperData & { onSent: () => void; onClose: () => void };

// Shows the paper first, so somebody reads it before the customer does
export function PaperDialog({ booking, stay, onSent, onClose }: Props) {
  const [data] = useState<PaperData>({ booking, stay }); // one PDF, as it was when the window opened
  const number = stay ? voucherNumber(booking, stay.position) : bookingNumber(booking);
  const title = stay ? `Voucher for ${stay.hotel}` : "Booking confirmation";
  const { pdf, failed } = usePdf(
    data,
    `${number.replaceAll("/", "-")} ${stay ? stay.hotel : "Booking confirmation"} ${booking.guestName}`,
    load,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const text = stay
    ? `Hello ${booking.guestName}, here is your voucher for ${stay.hotel} in ${stay.city}. Please show it when you check in.`
    : `Hello ${booking.guestName}, your trip is booked. Here is your booking confirmation ${number}.`;

  async function markSent() {
    await api(`/bookings/${booking.id}/sent`, {
      method: "POST",
      body: stay ? { paper: "voucher", stayId: stay.id } : { paper: "confirmation" },
    });
    onSent();
  }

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

  const send = () =>
    run(async () => {
      if (!pdf) return;
      const result = await sendPdf(pdf, booking.customerPhone, text);
      if (result === "closed") return;
      await markSent();
      if (result === "downloaded") setNotice(ATTACH_NOTICE);
      else onClose();
    });

  return (
    <Dialog title={title} isWide onClose={onClose}>
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* What the customer gets, big enough to read every line */}
        <div className="min-w-0 flex-1 rounded-box bg-track sm:h-[calc(100dvh-9.5rem)] sm:min-h-96">
          {failed && <p className="p-6 text-danger">The PDF could not be made. Close this window and try again.</p>}
          {!pdf && !failed && (
            <p role="status" className="grid h-full place-items-center p-6 text-muted">
              Making the PDF…
            </p>
          )}
          {pdf && (
            <iframe
              title={title}
              src={`${pdf.url}#view=FitH&navpanes=0`}
              className="hidden size-full rounded-box border border-line sm:block"
            />
          )}
          {/* A phone cannot show a PDF inside a page */}
          {pdf && <p className="p-6 text-center text-muted sm:hidden">Press Open to read it first.</p>}
        </div>

        <div className="flex flex-col gap-2.5 lg:w-72">
          <h3 className="text-lg font-semibold">Read it, then send it</h3>
          <p className="mb-2 text-muted">
            {stay
              ? "Look at the name, the hotel, the dates and the rooms."
              : "Look at the name, the dates, the hotels, the total and the balance."}{" "}
            Is something wrong? Close this window and change it in the booking.
          </p>
          {hasIndianScript(stay ? [booking.guestName, stay, booking.voucherNotes] : booking) && (
            <p role="alert" className="rounded-box bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              This paper has Hindi or Odia letters, and the PDF cannot print them. Write them in English letters first.
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-box bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          {notice ? (
            <>
              <p role="status" className="rounded-box bg-mist-soft px-4 py-3 text-sm font-medium text-mist-ink">
                {notice}
              </p>
              <Button variant="primary" onClick={onClose}>
                Done
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" disabled={!pdf || busy} onClick={send}>
                <MessageCircle aria-hidden className="size-4" /> Send on WhatsApp
              </Button>
              <Button disabled={!pdf || busy} onClick={() => run(async () => markSent().then(onClose))}>
                I already sent it
              </Button>
              <div className="mt-2 flex gap-2.5 *:flex-1">
                <Button disabled={!pdf} onClick={() => pdf && window.open(pdf.url, "_blank")}>
                  <ExternalLink aria-hidden className="size-4" /> Open
                </Button>
                <Button disabled={!pdf} onClick={() => pdf && downloadPdf(pdf)}>
                  <Download aria-hidden className="size-4" /> Download
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
