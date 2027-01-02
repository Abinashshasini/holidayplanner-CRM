"use client";

import { Download, FileText, History, Hotel, MessageCircle, Pencil, Route, ThumbsDown, ThumbsUp, TicketCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { Button, ButtonLink } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { Dialog, FormDialog } from "@/components/dialog";
import { TextField } from "@/components/form";
import { DataView } from "@/components/list";
import { NextStep } from "@/components/next-step";
import { Panel } from "@/components/panel";
import { PriceBreakdown } from "@/components/price-breakdown";
import { QuoteBadge } from "@/components/quote-parts";
import { RouteStrip } from "@/components/route-strip";
import { Tag } from "@/components/tag";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import {
  byHotel,
  formatDate,
  formatDateTime,
  formatPhone,
  formatRupees,
  hasIndianScript,
  isExpired,
  plural,
  quoteNumber,
  roomText,
  timeAndPlace,
  travellers,
} from "@/lib/format";
import { quoteStatuses, type Booking, type Quote, type QuoteStay } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ATTACH_NOTICE, downloadPdf, sendPdf } from "@/lib/use-pdf";
import { useQuotePdf } from "@/lib/use-quote-pdf";

const pdfButton = "inline-flex h-10 items-center gap-1.5 rounded-box px-3 text-sm font-medium text-primary-dark hover:bg-primary-soft";

const Stay = ({ place, rooms }: { place: string; rooms: QuoteStay[] }) => (
  <li>
    <span className="block font-medium">{rooms[0].hotel}</span>
    <span className="block text-muted">{place}</span>
    {rooms.map((line, i) => (
      <span key={i} className="block text-muted">
        {roomText(line)}
      </span>
    ))}
  </li>
);

function QuoteView({ quote, reload }: { quote: Quote; reload: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const firstName = quote.customerName.split(" ")[0];
  const { pdf, failed } = useQuotePdf(quote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [isAccepting, setIsAccepting] = useState(false);
  const [isPacking, setIsPacking] = useState(false); // saving it as a package
  const { isAdmin } = useUser();

  // Every button goes through here, so nobody can press two at once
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

  const setStatus = (status: "sent" | "rejected", message: string) =>
    run(async () => {
      await api(`/quotes/${quote.id}/status`, { method: "POST", body: { status } });
      toast(message);
      reload();
    });

  const makeVersion = () =>
    run(async () => {
      const draft = await api<Quote>(`/quotes/${quote.id}/versions`, { method: "POST" });
      router.push(`/quotes/${draft.id}/edit`);
    });

  // The booking is made when the customer says yes. Quotes from before that get theirs now.
  const openBooking = () =>
    run(async () => {
      const id = quote.bookingId ?? (await api<Booking>("/bookings", { method: "POST", body: { quoteId: quote.id } })).id;
      router.push(`/bookings/${id}`);
    });

  const accept = (acceptedOption: number) =>
    run(async () => {
      const saved = await api<Quote>(`/quotes/${quote.id}/status`, { method: "POST", body: { status: "accepted", acceptedOption } });
      toast("Booked. Well done!");
      router.push(`/bookings/${saved.bookingId}`);
    });

  const sendOnWhatsApp = () =>
    run(async () => {
      if (!pdf) return;
      // Lock the quote first, so what the customer reads can never be edited later
      if (quote.status === "draft") await api(`/quotes/${quote.id}/status`, { method: "POST", body: { status: "sent" } });
      const text = `Hello ${quote.customerName}, here is your quote for ${quote.title}. Please tell us if you would like any changes.`;
      try {
        if ((await sendPdf(pdf, quote.customerPhone, text)) === "downloaded") setNotice(ATTACH_NOTICE);
      } finally {
        reload();
      }
    });

  // Somebody can open an old version from a link. Then the newest one is the one to work with.
  const newest = quote.versions.reduce((a, b) => (b.version > a.version ? b : a), quote.versions[0]);
  const newer = quote.status === "rejected" && newest && newest.version > quote.version ? newest : undefined;

  const accepted = quote.acceptedOption === null ? undefined : quote.options[quote.acceptedOption];

  return (
    <>
      <BackLink href={quote.enquiryId ? `/enquiries/${quote.enquiryId}` : "/quotes"}>
        {quote.enquiryId ? `Back to ${quote.customerName}` : "All quotes"}
      </BackLink>
      <section className="mb-5 rounded-box bg-white p-5 shadow-card sm:p-6">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-muted">{quoteNumber(quote)}</span>
              <QuoteBadge quote={quote} isReplaced={!!newer} />
            </div>
            <h1 className="mt-3 text-3xl leading-tight text-balance">{quote.title}</h1>
            <p className="mt-3 text-muted">
              <Link href={`/customers/${quote.customerId}`} className="font-medium text-ink underline-offset-4 hover:underline">
                {quote.customerName}
              </Link>
              , {formatPhone(quote.customerPhone)}
            </p>
          </div>
        </div>
        <RouteStrip stops={quote.stops} startDate={quote.startDate} />
      </section>

      {error && (
        <p role="alert" className="mb-5 rounded-box bg-danger-soft px-5 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {hasIndianScript([
        quote.customerName,
        quote.title,
        quote.message,
        quote.arrival,
        quote.departure,
        quote.days,
        quote.options,
        quote.document,
      ]) && (
        <p role="alert" className="mb-5 rounded-box bg-danger-soft px-5 py-3 text-sm font-medium text-danger">
          This quote has Hindi or Odia letters, and the PDF cannot print them. Write them in English letters before you send it.
        </p>
      )}
      {notice && (
        <p role="status" className="mb-5 rounded-box bg-mist-soft px-5 py-3 text-sm font-medium text-mist-ink">
          {notice}
        </p>
      )}

      <div className="mb-5">
        {quote.status === "draft" && (
          <NextStep
            title={`Check the quote, then send it to ${firstName}`}
            actions={
              <>
                <Button variant="primary" disabled={!pdf || busy} onClick={sendOnWhatsApp}>
                  <MessageCircle aria-hidden className="size-4" /> Send on WhatsApp
                </Button>
                <ButtonLink href={`/quotes/${quote.id}/edit`}>
                  <Pencil aria-hidden className="size-4" /> Change the quote
                </ButtonLink>
                <Button disabled={busy} onClick={() => setStatus("sent", "Saved. Now wait for the answer.")}>
                  I already sent it
                </Button>
              </>
            }
          >
            Read the PDF on this page first. Is the name right? The dates? The price?
          </NextStep>
        )}
        {quote.status === "sent" && (
          <NextStep
            title={`What did ${firstName} say?`}
            actions={
              <>
                <Button variant="primary" disabled={busy} onClick={() => setIsAccepting(true)}>
                  <ThumbsUp aria-hidden className="size-4" /> Yes, book it
                </Button>
                <Button disabled={busy} onClick={makeVersion}>
                  <Pencil aria-hidden className="size-4" /> Wants changes
                </Button>
                <Button disabled={busy} onClick={() => setStatus("rejected", "Saved: the customer said no")}>
                  <ThumbsDown aria-hidden className="size-4" /> No
                </Button>
                <Button disabled={!pdf || busy} onClick={sendOnWhatsApp}>
                  <MessageCircle aria-hidden className="size-4" /> Send it again
                </Button>
              </>
            }
          >
            {isExpired(quote)
              ? `This price ended on ${formatDate(quote.validUntil)}. Check the price again before you say yes.`
              : `You sent it ${quote.sentAt ? `on ${formatDateTime(quote.sentAt)}` : ""}. The price is good until ${formatDate(quote.validUntil)}.`}
          </NextStep>
        )}
        {quote.status === "accepted" && accepted && (
          <NextStep
            title={`Booked: ${accepted.name}, ${formatRupees(accepted.price.total)}`}
            actions={
              <>
                <Button variant="primary" disabled={busy} onClick={openBooking}>
                  <TicketCheck aria-hidden className="size-4" /> Open the booking
                </Button>
                <Button disabled={busy} onClick={makeVersion}>
                  <Pencil aria-hidden className="size-4" /> Wants changes
                </Button>
                <Button disabled={busy} onClick={() => setStatus("rejected", "Saved: the customer cancelled")}>
                  Customer cancelled
                </Button>
              </>
            }
          >
            {firstName} said yes. The payment, the confirmation and the hotel vouchers are in the booking.
          </NextStep>
        )}
        {newer && (
          <NextStep
            title="This is an older version"
            actions={
              <>
                <ButtonLink href={`/quotes/${newer.id}`} variant="primary">
                  <FileText aria-hidden className="size-4" /> Open version {newer.version}
                </ButtonLink>
                <Button disabled={busy} onClick={() => setIsAccepting(true)}>
                  They want this one after all
                </Button>
              </>
            }
          >
            You changed this quote later. Work with the newest version, so {firstName} sees the right price.
          </NextStep>
        )}
        {quote.status === "rejected" && !newer && (
          <NextStep
            title={`${firstName} said no`}
            actions={
              <>
                <Button variant="primary" disabled={busy} onClick={makeVersion}>
                  <Pencil aria-hidden className="size-4" /> Make a new offer
                </Button>
                <Button disabled={busy} onClick={() => setIsAccepting(true)}>
                  They said yes after all
                </Button>
              </>
            }
          >
            You can change the hotels or give a discount, and try once more.
          </NextStep>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-5">
          {quote.options.map((option, i) => (
            <Panel
              key={i}
              title={option.name}
              icon={Hotel}
              hint={quote.options.length > 1 ? `Choice ${i + 1}` : undefined}
              action={quote.acceptedOption === i && <Tag color="leaf">Booked</Tag>}
            >
              <PriceBreakdown option={option} gstPercent={quote.gstPercent} />
              {quote.status === "draft" && (
                <ButtonLink href={`/quotes/${quote.id}/edit#price`} className="mt-4 w-full">
                  Round up or give a discount
                </ButtonLink>
              )}
              <ul className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                {quote.refresh && option.refresh && (
                  <Stay place={`${quote.refresh.city}, to freshen up on arrival`} rooms={[option.refresh]} />
                )}
                {option.stays.flatMap((lines, n) =>
                  byHotel(lines).map((rooms) => (
                    <Stay
                      key={`${n}-${rooms[0].hotelId}`}
                      place={`${quote.stops[n].city}, ${plural(quote.stops[n].nights, "night")}`}
                      rooms={rooms}
                    />
                  )),
                )}
              </ul>
            </Panel>
          ))}
          <DetailList
            items={[
              ["Travellers", travellers(quote.adults, quote.childrenAges)],
              [
                "Vehicle",
                quote.vehicle ? `${quote.vehicle.count} x ${quote.vehicle.name}, ${plural(quote.vehicle.days, "day")}` : "Not included",
              ],
              ["Arrival", timeAndPlace(quote.arrivalTime, quote.arrival)],
              ["Departure", timeAndPlace(quote.departureTime, quote.departure)],
              ["Made by", quote.createdByName],
            ]}
          />
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-box bg-white p-5 shadow-card">
              <p className="mr-auto text-muted">Do you sell this trip often?</p>
              <Button onClick={() => setIsPacking(true)}>
                <Route aria-hidden className="size-4" /> Save as a package
              </Button>
            </div>
          )}
          {quote.versions.length > 1 && (
            <Panel title="Older and newer quotes" icon={History}>
              <ul className="space-y-2 text-sm">
                {quote.versions.map((version) => (
                  <li key={version.id} className="flex justify-between gap-4">
                    {version.id === quote.id ? (
                      <span className="font-medium">Version {version.version}, open now</span>
                    ) : (
                      <Link
                        href={`/quotes/${version.id}`}
                        className="font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
                      >
                        Version {version.version}
                      </Link>
                    )}
                    <span className="text-muted">{quoteStatuses[version.status]}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <Panel
          title="What the customer gets"
          icon={FileText}
          className="lg:sticky lg:top-24"
          action={
            pdf && (
              <span className="flex flex-wrap gap-2">
                <a href={pdf.url} target="_blank" rel="noreferrer" className={pdfButton}>
                  Open
                </a>
                <button type="button" onClick={() => downloadPdf(pdf)} className={pdfButton}>
                  <Download aria-hidden className="size-4" /> Download
                </button>
              </span>
            )
          }
        >
          {failed && <p className="text-sm text-danger">The PDF could not be made. Reload the page to try again.</p>}
          {!pdf && !failed && <p className="text-sm text-muted">Making the PDF…</p>}
          {pdf && (
            <iframe
              title="The quote as a PDF"
              src={`${pdf.url}#view=FitH`}
              className="hidden h-[70dvh] w-full rounded-box border border-line sm:block"
            />
          )}
          {pdf && <p className="text-sm text-muted sm:hidden">Press Open to read it.</p>}
        </Panel>
      </div>

      {isPacking && (
        <FormDialog
          title="Save as a package"
          submitLabel="Save package"
          onClose={() => setIsPacking(false)}
          onSubmit={async (data) => {
            await api("/packages", { method: "POST", body: { quoteId: quote.id, title: data.get("title") } });
            setIsPacking(false);
            toast("Saved. You can choose it in the next quote.");
          }}
        >
          <p>We keep the cities and the plan of each day. The customer, the dates, the hotels and the price are not in it.</p>
          <TextField label="Name of the package" name="title" defaultValue={quote.title} maxLength={120} required />
        </FormDialog>
      )}
      {isAccepting && (
        <Dialog title={quote.options.length > 1 ? "Which one did they choose?" : "Book this trip?"} onClose={() => setIsAccepting(false)}>
          <div className="space-y-2">
            {quote.options.map((option, i) => (
              <button
                key={i}
                type="button"
                disabled={busy}
                onClick={() => accept(i)}
                className="flex w-full items-center justify-between gap-4 rounded-box border border-field px-5 py-4 text-left hover:border-ink hover:bg-band"
              >
                <span className="font-medium">{option.name}</span>
                <span className="font-medium tabular-nums">{formatRupees(option.price.total)}</span>
              </button>
            ))}
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
          <p className="mt-4 text-sm text-muted">Press the price to book it. Then you write down the payment.</p>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => setIsAccepting(false)}>Cancel</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function QuotePage() {
  const { id } = useParams<{ id: string }>();
  const quote = useApi<Quote>(`/quotes/${id}`);
  return <DataView state={quote}>{(data) => <QuoteView key={data.id} quote={data} reload={quote.reload} />}</DataView>;
}
