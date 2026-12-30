"use client";

import { ArrowLeft, CalendarClock, FileText, MapPin, MessageCircle, Pencil, Phone, PhoneMissed, StickyNote } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button, ButtonLink } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { Dialog } from "@/components/dialog";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp } from "@/components/enquiry-parts";
import { DataView } from "@/components/list";
import { NextStep } from "@/components/next-step";
import { Panel } from "@/components/panel";
import { QuoteTable } from "@/components/quote-parts";
import { StatusLine } from "@/components/status-line";
import { useToast } from "@/components/toast";
import { WhenPicker } from "@/components/when-picker";
import { api } from "@/lib/api";
import { formatDate, formatRupees, formatWhen, plural, travellers, whatsAppLink } from "@/lib/format";
import { sources, statuses, type Enquiry, type Page, type QuoteRow, type Status } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type Change = { status?: Status; nextFollowUpAt?: string | null };
type StepProps = { enquiry: Enquiry; quotes: QuoteRow[]; change: (change: Change, message: string) => void };

// In 3 hours, or tomorrow morning when that would be too late in the evening
function tryAgainAt() {
  const time = new Date(Date.now() + 3 * 3_600_000);
  if (time.getHours() >= 20 || time.getHours() < 9) {
    if (time.getHours() >= 20) time.setDate(time.getDate() + 1);
    time.setHours(11, 0, 0, 0);
  }
  return time.toISOString();
}

// Looks at how far the customer is, and shows the one thing to do now
function WhatNow({ enquiry, quotes, change }: StepProps) {
  const name = enquiry.customerName.split(" ")[0];
  // Newest first, so the first one of each number is the latest version. Older versions do not count.
  const latest = quotes.filter((quote, i) => quotes.findIndex((other) => other.number === quote.number) === i);
  const booked = quotes.find((quote) => quote.status === "accepted");
  // After a booking, only a change to the booked quote is work to do
  const draft = latest.find((quote) => quote.status === "draft" && (enquiry.status !== "won" || quote.number === booked?.number));
  const waiting = latest.find((quote) => quote.status === "sent");
  const refused = latest.find((quote) => quote.status === "rejected");

  if (enquiry.status === "lost") {
    return (
      <NextStep
        title="This customer did not book"
        actions={
          <Button variant="primary" onClick={() => change({ status: "contacted" }, "The enquiry is open again")}>
            They came back
          </Button>
        }
      >
        There is nothing to do. If they call again, press the button and continue.
      </NextStep>
    );
  }
  if (enquiry.status === "won" && !draft) {
    return (
      <NextStep
        title="The trip is booked"
        actions={
          booked && (
            <ButtonLink href={`/quotes/${booked.id}`} variant="primary">
              See the trip
            </ButtonLink>
          )
        }
      >
        Well done. Open the trip to see the hotels, the car and the price.
      </NextStep>
    );
  }
  if (draft) {
    return (
      <NextStep
        title={`Send the quote to ${name}`}
        actions={
          <>
            <ButtonLink href={`/quotes/${draft.id}`} variant="primary">
              <FileText aria-hidden className="size-4" /> Open the quote
            </ButtonLink>
          </>
        }
      >
        The quote is ready, but it is not sent yet.
      </NextStep>
    );
  }
  if (waiting) {
    return (
      <NextStep
        title={`Ask ${name} about the quote`}
        actions={
          <>
            <ButtonLink href={`/quotes/${waiting.id}`} variant="primary">
              <FileText aria-hidden className="size-4" /> Open the quote
            </ButtonLink>
          </>
        }
      >
        Call them. Then open the quote and tell us what they said: yes, no, or wants changes.
      </NextStep>
    );
  }
  if (refused) {
    return (
      <NextStep
        title={`Make ${name} a better offer`}
        actions={
          <>
            <ButtonLink href={`/quotes/${refused.id}`} variant="primary">
              <FileText aria-hidden className="size-4" /> Open the quote
            </ButtonLink>
          </>
        }
      >
        They said no to the last quote. Open it to change the hotels or give a discount.
      </NextStep>
    );
  }
  if (enquiry.status === "new") {
    return (
      <NextStep
        title={`Call ${name}`}
        actions={
          <>
            <Button variant="primary" onClick={() => change({ status: "contacted" }, `Saved: you talked with ${name}`)}>
              <Phone aria-hidden className="size-4" /> We talked
            </Button>
            <Button
              onClick={() => {
                const time = tryAgainAt();
                change({ nextFollowUpAt: time }, `Call again: ${formatWhen(time)}`);
              }}
            >
              <PhoneMissed aria-hidden className="size-4" /> No answer
            </Button>
          </>
        }
      >
        <a href={`tel:${enquiry.customerPhone}`} className="block text-2xl text-ink">
          {enquiry.customerPhone}
        </a>
        Ask for the dates, how many people, and which hotels they like.
      </NextStep>
    );
  }
  return (
    <NextStep
      title={`Make a quote for ${name}`}
      actions={
        <>
          <ButtonLink href={`/quotes/new?enquiry=${enquiry.id}`} variant="primary">
            <FileText aria-hidden className="size-4" /> Make quote
          </ButtonLink>
        </>
      }
    >
      It is one page. You can change everything before you send it.
    </NextStep>
  );
}

function EnquiryView({ enquiry, quotes, reload }: { enquiry: Enquiry; quotes: QuoteRow[]; reload: () => void }) {
  const toast = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isAskingWhen, setIsAskingWhen] = useState(false);
  const [nextCall, setNextCall] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  async function patch(body: Change) {
    setError(undefined);
    try {
      await api(`/enquiries/${enquiry.id}`, { method: "PATCH", body });
      reload();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      return false;
    }
  }

  // Every change can be taken back for a few seconds
  async function change(body: Change, message: string) {
    const before: Change = {};
    if ("status" in body) before.status = enquiry.status;
    if ("nextFollowUpAt" in body) before.nextFollowUpAt = enquiry.nextFollowUpAt;
    if (await patch(body)) toast(message, () => patch(before));
  }

  return (
    <>
      <Link href="/enquiries" className="mb-5 inline-flex items-center gap-2 text-sm hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> All enquiries
      </Link>
      <header className="mb-5 rounded-box bg-white p-5 shadow-card flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar name={enquiry.customerName} size="size-16 text-xl" />
          <div>
            <h1 className="text-3xl leading-tight text-balance">{enquiry.customerName}</h1>
            <p className="mt-2 text-lg text-muted">{enquiry.customerPhone}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* A computer cannot make a phone call, so this shows on phones only */}
          <a
            href={`tel:${enquiry.customerPhone}`}
            className="hidden h-11 items-center gap-2 rounded-box bg-primary px-5 text-sm font-medium text-white pointer-coarse:flex"
          >
            <Phone aria-hidden className="size-4" /> Call
          </a>
          <a
            href={whatsAppLink(enquiry.customerPhone)}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center gap-2 rounded-box border border-ink/15 bg-white px-5 text-sm font-medium hover:border-ink"
          >
            <MessageCircle aria-hidden className="size-4" /> WhatsApp
          </a>
          <Button onClick={() => setIsEditing(true)}>
            <Pencil aria-hidden className="size-4" /> Change details
          </Button>
        </div>
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded-box bg-danger-soft px-5 py-3 font-medium text-danger">
          {error}
        </p>
      )}

      {enquiry.status !== "lost" && (
        <div className="mb-5 rounded-box bg-white p-5 shadow-card">
          <StatusLine status={enquiry.status} />
        </div>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <WhatNow enquiry={enquiry} quotes={quotes} change={change} />
        <Panel title="Next call" icon={CalendarClock}>
          <p className="text-lg">
            <FollowUp enquiry={enquiry} />
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button onClick={() => setIsAskingWhen(true)}>{enquiry.nextFollowUpAt ? "Change the time" : "Set a time"}</Button>
            {enquiry.status !== "won" && enquiry.status !== "lost" && (
              <Button onClick={() => change({ status: "lost", nextFollowUpAt: null }, `Moved to ${statuses.lost}`)}>
                They will not book
              </Button>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="The trip they want" icon={MapPin} flush className="mt-5">
        <DetailList
          items={[
            ["Trip", enquiry.destination],
            ["Start date", enquiry.startDate && formatDate(enquiry.startDate)],
            ["Nights", enquiry.nights && plural(enquiry.nights, "night")],
            ["Travellers", travellers(enquiry.adults, enquiry.childrenAges)],
            ["Budget", enquiry.budget && formatRupees(enquiry.budget)],
            ["Hotel", enquiry.hotelStars && `${enquiry.hotelStars} star`],
            ["Travelling from", enquiry.fromCity],
            ["Found us through", sources[enquiry.source]],
            ["Looked after by", enquiry.assignedToName],
          ]}
        />
      </Panel>
      {enquiry.note && (
        <Panel title="Note" icon={StickyNote} className="mt-5">
          <p className="whitespace-pre-line">{enquiry.note}</p>
        </Panel>
      )}

      {quotes.length > 0 && (
        <Panel title="Quotes" icon={FileText} flush className="mt-5">
          <QuoteTable rows={quotes} showCustomer={false} />
        </Panel>
      )}

      {isEditing && (
        <EnquiryDialog
          title="Change details"
          enquiry={enquiry}
          onClose={() => setIsEditing(false)}
          onSaved={() => {
            setIsEditing(false);
            reload();
          }}
        />
      )}
      {isAskingWhen && (
        <Dialog title={`When will you call ${enquiry.customerName}?`} onClose={() => setIsAskingWhen(false)}>
          <WhenPicker value={nextCall} onChange={setNextCall} />
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => setIsAskingWhen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!nextCall}
              onClick={() => {
                setIsAskingWhen(false);
                if (nextCall) change({ nextFollowUpAt: nextCall }, `Next call: ${formatWhen(nextCall)}`);
                setNextCall(null);
              }}
            >
              Save
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function EnquiryPage() {
  const { id } = useParams<{ id: string }>();
  const enquiry = useApi<Enquiry>(`/enquiries/${id}`);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?enquiryId=${id}&limit=50`);
  // The next step depends on the quotes, so wait for both
  const state = { ...enquiry, data: enquiry.data && quotes.data ? enquiry.data : undefined, error: enquiry.error ?? quotes.error };
  return (
    <DataView state={state}>
      {(data) => (
        <EnquiryView
          enquiry={data}
          quotes={quotes.data?.items ?? []}
          reload={() => {
            enquiry.reload();
            quotes.reload();
          }}
        />
      )}
    </DataView>
  );
}
