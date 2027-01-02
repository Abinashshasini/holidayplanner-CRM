"use client";

import { CalendarDays, ChartNoAxesColumn, ChevronRight, Milestone, Phone, Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { BookingTag } from "@/components/bookings/booking-tag";
import { Button, ButtonLink } from "@/components/button";
import { useInbox } from "@/components/inbox";
import { NextStep } from "@/components/next-step";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { LeadChart, LeadProgress } from "@/components/home/charts";
import { SetupSteps } from "@/components/home/setup-steps";
import { DataView } from "@/components/list";
import { Panel } from "@/components/panel";
import { Tag } from "@/components/tag";
import { useUser } from "@/components/user-context";
import { bookingStep } from "@/lib/booking";
import { cityNames, formatDate, formatPhone, formatRupees, formatWhen, plural } from "@/lib/format";
import { sourceIcons } from "@/lib/icons";
import { sources, type BookingRow, type Dashboard, type Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

const todayInWords = () => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

type FigureProps = { href: string; value: React.ReactNode; label: string };

const Figure = ({ href, value, label }: FigureProps) => (
  <Link href={href} className="rounded-box bg-white p-4 shadow-card sm:p-5 hover:ring-1 hover:ring-ink">
    <span className="block text-2xl leading-none sm:text-3xl font-semibold tracking-tight">{value}</span>
    <span className="mt-2.5 block text-sm text-muted">{label}</span>
  </Link>
);

type FollowUp = Dashboard["followUps"]["items"][number];

const isLate = (call: FollowUp) => new Date(call.nextFollowUpAt) < new Date();

// The number is right here, because calling is what this list is for
// An admin sees the calls of everybody, so there each row says whose call it is.
const CallRows = ({ calls, showPerson }: { calls: FollowUp[]; showPerson: boolean }) => (
  <ul className="divide-y divide-line">
    {calls.map((call) => (
      <li key={call.id} className="flex items-center gap-3 py-1.5">
        <Link href={`/enquiries/${call.id}`} className="group -ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-box p-2 hover:bg-band">
          <Avatar name={call.customerName} size="size-10 text-sm" />
          <span className="grid min-w-0 flex-1 gap-x-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <span className="min-w-0">
              <span className="block truncate font-medium">{call.customerName}</span>
              <span className="block truncate text-sm text-muted">
                {call.destination ?? "Trip not decided"}
                {showPerson && `, ${call.assignedToName ?? "nobody yet"}`}
              </span>
            </span>
            <span className="text-sm sm:text-right">
              <span className="font-medium max-sm:hidden sm:block">{formatPhone(call.customerPhone)}</span>
              <span className={isLate(call) ? "font-medium text-late" : "text-muted"}>{formatWhen(call.nextFollowUpAt)}</span>
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted group-hover:text-primary" />
        </Link>
        {/* A computer cannot make a phone call, so this shows on phones only */}
        <a
          href={`tel:${call.customerPhone}`}
          aria-label={`Call ${call.customerName}`}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-white pointer-fine:hidden"
        >
          <Phone aria-hidden className="size-5" />
        </a>
      </li>
    ))}
  </ul>
);

function CallsToday({ followUps }: { followUps: Dashboard["followUps"] }) {
  const { isAdmin } = useUser();
  const { items, total } = followUps;
  const late = items.filter(isLate);
  const later = items.filter((call) => !isLate(call));
  return (
    <div id="calls" className="scroll-mt-24">
      <Panel
        title="Calls today"
        icon={Phone}
        action={
          total > items.length && (
            <Link href="/enquiries?followUp=due" className="text-sm underline underline-offset-4">
              See all {total}
            </Link>
          )
        }
      >
        {items.length === 0 && (
          <p className="rounded-box bg-band px-6 py-10 text-center text-sm text-muted">
            No calls left for today. When you set a next call on an enquiry, it shows here.
          </p>
        )}
        {late.length > 0 && (
          <section>
            <h3 className="flex items-center gap-2 text-sm text-muted">
              <Tag color="late">Late</Tag> Call them first
            </h3>
            <CallRows calls={late} showPerson={isAdmin} />
          </section>
        )}
        {later.length > 0 && (
          <section className={late.length > 0 ? "mt-4" : ""}>
            <h3>
              <Tag color="mist">Later today</Tag>
            </h3>
            <CallRows calls={later} showPerson={isAdmin} />
          </section>
        )}
      </Panel>
    </div>
  );
}

// "2027-01-07" becomes the two lines of a calendar page: 7 and Jan
function DayTile({ date }: { date: string }) {
  const [day, month] = formatDate(date).split(" ");
  return (
    <span className="grid size-12 shrink-0 place-content-center rounded-box bg-band text-center leading-tight">
      <span className="font-semibold">{day}</span>
      <span className="text-xs">{month}</span>
    </span>
  );
}

type TripsProps = { trips: Dashboard["trips"]; bookings: BookingRow[] };

// The tag says what is still to do before the guests arrive
const NextTrips = ({ trips, bookings }: TripsProps) => (
  <Panel
    title="Next trips"
    icon={CalendarDays}
    action={
      trips.length > 0 && (
        <Link href="/bookings" className="text-sm underline underline-offset-4">
          See all
        </Link>
      )
    }
  >
    {trips.length === 0 && <p className="rounded-box bg-band px-6 py-10 text-center text-sm text-muted">Booked trips show here.</p>}
    <ul className="-my-1 divide-y divide-line">
      {trips.map((trip) => {
        const booking = bookings.find((row) => row.id === trip.bookingId);
        return (
          <li key={trip.id}>
            <Link
              href={trip.bookingId ? `/bookings/${trip.bookingId}` : `/quotes/${trip.id}`}
              className="group flex items-center gap-3 py-3"
            >
              <DayTile date={trip.startDate} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium group-hover:underline">{trip.customerName}</span>
                <span className="block truncate text-sm text-muted">
                  {cityNames(trip.stops).join(" then ")}, {plural(trip.nights, "night")}
                </span>
              </span>
              {booking && <BookingTag step={bookingStep(booking)} />}
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted group-hover:text-primary" />
            </Link>
          </li>
        );
      })}
    </ul>
  </Panel>
);

const LeadSources = ({ bySource }: { bySource: Dashboard["bySource"] }) => (
  <ul className="flex flex-wrap gap-2">
    {bySource.map(({ source, count }) => {
      const Icon = sourceIcons[source];
      return (
        <li key={source} className="flex items-center gap-2 rounded-box bg-band px-3 py-2 text-sm">
          <Icon aria-hidden className="size-4 text-muted" strokeWidth={1.75} />
          {sources[source]}
          <span className="font-semibold">{count}</span>
        </li>
      );
    })}
  </ul>
);

const NewEnquiries = ({ data }: { data: Dashboard }) => (
  <Panel title="New enquiries" icon={ChartNoAxesColumn}>
    <LeadChart perDay={data.perDay} />
    {data.bySource.length > 0 && (
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-3 text-sm text-muted">Where the last 30 days came from</p>
        <LeadSources bySource={data.bySource} />
      </div>
    )}
  </Panel>
);

export default function HomePage() {
  const router = useRouter();
  const user = useUser();
  const dashboard = useApi<Dashboard>("/dashboard");
  const bookings = useApi<Page<BookingRow>>(`/bookings?limit=100${user.isAdmin ? "" : `&assignedTo=${user.id}`}`);
  const inbox = useInbox();
  const openBookings = bookings.data ? bookings.data.items.filter((row) => bookingStep(row) !== "ready").length : "…";
  const [isAdding, setIsAdding] = useState(false);

  return (
    <DataView state={dashboard}>
      {(data) => (
        <>
          <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-box bg-white p-5 shadow-card sm:p-6">
            <div>
              <p className="mb-2 text-sm text-muted">{todayInWords()}</p>
              <h1 className="text-2xl leading-tight sm:text-3xl">
                {greeting()}, {user.name.split(" ")[0]}
              </h1>
              <p className="mt-1 text-lg text-primary-dark">
                {data.followUps.total === 0
                  ? "No calls left for today."
                  : user.isAdmin
                    ? `The team has ${plural(data.followUps.total, "call")} to make today.`
                    : `You have ${plural(data.followUps.total, "call")} to make today.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/help">How it works</ButtonLink>
              <Button variant="primary" onClick={() => setIsAdding(true)}>
                <Plus aria-hidden className="size-4" /> Add enquiry
              </Button>
            </div>
          </header>

          {/* The first thing an admin does in the morning, and the first thing sales want to know */}
          {inbox.waiting > 0 && (
            <div className="mt-5">
              <NextStep
                title={`${plural(inbox.waiting, "enquiry")} ${inbox.waiting === 1 ? "waits" : "wait"} for a person`}
                actions={
                  <ButtonLink href="/enquiries?assignedTo=nobody" variant="primary">
                    <UserPlus aria-hidden className="size-4" /> Give {inbox.waiting === 1 ? "it" : "them"} out
                  </ButtonLink>
                }
              >
                Nobody will call {inbox.waiting === 1 ? "this customer" : "these customers"} until you choose who looks after{" "}
                {inbox.waiting === 1 ? "it" : "them"}.
              </NextStep>
            </div>
          )}
          {inbox.newForMe > 0 && (
            <div className="mt-5">
              <NextStep
                title={`You got ${plural(inbox.newForMe, "new enquiry")}`}
                actions={
                  <ButtonLink href={user.isAdmin ? `/enquiries?assignedTo=${user.id}` : "/enquiries"} variant="primary">
                    Open my enquiries
                  </ButtonLink>
                }
              >
                Look for the “New for you” mark. Call soon, because the customer may ask others too.
              </NextStep>
            </div>
          )}

          <div className="my-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            <Figure
              href="/enquiries"
              value={data.leads.thisMonth}
              label={user.isAdmin ? "new enquiries this month" : "your new enquiries this month"}
            />
            <Figure href="/quotes?status=sent" value={data.quotes.waiting} label="quotes waiting for an answer" />
            <Figure href="/bookings" value={openBookings} label="booked trips with work to do" />
            <Figure
              href="/quotes?status=accepted"
              value={formatRupees(data.quotes.wonValue)}
              label={`from ${plural(data.quotes.wonCount, "trip")} booked this month`}
            />
          </div>

          {user.isAdmin && <SetupSteps setup={data.setup} />}

          {/* Sales see only their work: who to call, and who travels soon. The charts are for an admin. */}
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
            <div className="space-y-5">
              <CallsToday followUps={data.followUps} />
              {user.isAdmin && (
                <Panel title="From first call to booking" icon={Milestone}>
                  <LeadProgress byStatus={data.byStatus} />
                </Panel>
              )}
            </div>
            <div className="space-y-5">
              {user.isAdmin && <NewEnquiries data={data} />}
              <NextTrips trips={data.trips} bookings={bookings.data?.items ?? []} />
            </div>
          </div>

          {isAdding && (
            <EnquiryDialog
              title="Add enquiry"
              onClose={() => setIsAdding(false)}
              onSaved={(enquiry) => router.push(`/enquiries/${enquiry.id}`)}
            />
          )}
        </>
      )}
    </DataView>
  );
}
