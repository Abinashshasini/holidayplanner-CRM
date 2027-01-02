"use client";

import { CalendarClock, FileText, MapPin, Pencil, Phone, PhoneMissed, StickyNote, UserPlus } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BackLink } from "@/components/back-link";
import { Button, ButtonLink } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { Dialog } from "@/components/dialog";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, personName } from "@/components/enquiry-parts";
import { GiveDialog, useGive } from "@/components/give-dialog";
import { useInbox } from "@/components/inbox";
import { DataView } from "@/components/list";
import { NextStep } from "@/components/next-step";
import { Panel } from "@/components/panel";
import { PersonHeader } from "@/components/person-header";
import { QuoteTable } from "@/components/quote-parts";
import { StatusLine } from "@/components/status-line";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { WhenPicker } from "@/components/when-picker";
import { api } from "@/lib/api";
import { formatDate, formatPhone, formatRupees, formatWhen, plural, travellers } from "@/lib/format";
import { isNewFor, isWaiting } from "@/lib/sharing";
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
            <ButtonLink href={booked.bookingId ? `/bookings/${booked.bookingId}` : `/quotes/${booked.id}`} variant="primary">
              Open the booking
            </ButtonLink>
          )
        }
      >
        Well done. Open the booking for the payment, the confirmation and the hotel vouchers.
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
          {formatPhone(enquiry.customerPhone)}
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

// Before anything else, an admin chooses who does the work
function GiveStep({ enquiry, reload, onGive }: { enquiry: Enquiry; reload: () => void; onGive: () => void }) {
  const me = useUser();
  const toast = useToast();
  const give = useGive({ enquiries: [enquiry], onChanged: reload });
  return (
    <NextStep
      title={`Who looks after ${enquiry.customerName.split(" ")[0]}?`}
      actions={
        <>
          <Button variant="primary" onClick={onGive}>
            <UserPlus aria-hidden className="size-4" /> Give to…
          </Button>
          <Button onClick={() => give(me).catch((err: Error) => toast(err.message))}>I will do it</Button>
        </>
      }
    >
      {enquiry.assignedToName
        ? `${enquiry.assignedToName} is switched off and cannot log in. Give this customer to someone else.`
        : "Nobody has this customer yet, so nobody will call. Sales do not see it until you give it to someone."}
    </NextStep>
  );
}

// "Sita Das looks after this customer. Given today, 11:20 am, not opened yet."
function lookedAfter(enquiry: Enquiry, me: { id: string; isAdmin: boolean }) {
  if (!enquiry.assignedTo) return "Nobody looks after this customer yet";
  if (enquiry.assignedTo === me.id) return "You look after this customer";
  const isUnread = me.isAdmin && enquiry.assignedAt && !enquiry.openedAt;
  return `${personName(enquiry)} looks after this customer${isUnread ? `. Given: ${formatWhen(enquiry.assignedAt!)}. Not opened yet` : ""}`;
}

function EnquiryView({ enquiry, quotes, reload }: { enquiry: Enquiry; quotes: QuoteRow[]; reload: () => void }) {
  const toast = useToast();
  const me = useUser();
  const { refresh } = useInbox();
  const [isGiving, setIsGiving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isAskingWhen, setIsAskingWhen] = useState(false);
  const [nextCall, setNextCall] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  // After a yes or a no there is no call to plan, unless one was already set
  const hasNextCall = (enquiry.status !== "won" && enquiry.status !== "lost") || enquiry.nextFollowUpAt !== null;

  // The "New for you" mark goes away once the person has seen it
  const isNew = isNewFor(me.id, enquiry);
  useEffect(() => {
    if (isNew) api(`/enquiries/${enquiry.id}/opened`, { method: "POST" }).then(refresh, () => undefined);
  }, [isNew, enquiry.id, refresh]);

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
      <BackLink href="/enquiries">All enquiries</BackLink>
      <PersonHeader name={enquiry.customerName} phone={enquiry.customerPhone} note={lookedAfter(enquiry, me)}>
        {me.isAdmin && !isWaiting(enquiry) && (
          <Button onClick={() => setIsGiving(true)}>
            <UserPlus aria-hidden className="size-4" /> Give to someone else
          </Button>
        )}
        <Button onClick={() => setIsEditing(true)}>
          <Pencil aria-hidden className="size-4" /> Change details
        </Button>
      </PersonHeader>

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

      <div className={hasNextCall ? "grid items-stretch gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]" : ""}>
        {me.isAdmin && isWaiting(enquiry) ? (
          <GiveStep enquiry={enquiry} reload={reload} onGive={() => setIsGiving(true)} />
        ) : (
          <WhatNow enquiry={enquiry} quotes={quotes} change={change} />
        )}
        {hasNextCall && (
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
        )}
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

      {isGiving && <GiveDialog enquiries={[enquiry]} onChanged={reload} onClose={() => setIsGiving(false)} />}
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
