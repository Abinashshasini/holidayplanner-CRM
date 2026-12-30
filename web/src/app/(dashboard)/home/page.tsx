"use client";

import { CalendarDays, ChartNoAxesColumn, ChevronRight, Milestone, Phone, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button, ButtonLink } from "@/components/button";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { LeadChart, LeadProgress } from "@/components/home/charts";
import { SetupSteps } from "@/components/home/setup-steps";
import { DataView } from "@/components/list";
import { Panel } from "@/components/panel";
import { Tag } from "@/components/tag";
import { useUser } from "@/components/user-context";
import { formatDate, formatRupees, formatWhen, plural } from "@/lib/format";
import { sourceIcons } from "@/lib/icons";
import { sources, type Dashboard } from "@/lib/types";
import { useApi } from "@/lib/use-api";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

const todayInWords = () => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

type FigureProps = { href: string; value: React.ReactNode; label: string };

const Figure = ({ href, value, label }: FigureProps) => (
  <Link href={href} className="rounded-box bg-white p-5 shadow-card hover:ring-1 hover:ring-ink">
    <span className="block text-3xl leading-none font-semibold tracking-tight">{value}</span>
    <span className="mt-2.5 block text-sm text-muted">{label}</span>
  </Link>
);

type FollowUp = Dashboard["followUps"]["items"][number];

const isLate = (call: FollowUp) => new Date(call.nextFollowUpAt) < new Date();

function CallRows({ calls }: { calls: FollowUp[] }) {
  return (
    <ul className="divide-y divide-line">
      {calls.map((call) => (
        <li key={call.id} className="flex items-center gap-3 py-3">
          <Avatar name={call.customerName} size="size-10 text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{call.customerName}</span>
            <span className="block truncate text-sm text-muted">{call.destination ?? "Trip not decided"}</span>
          </span>
          <span className={`text-right text-sm ${isLate(call) ? "font-medium text-late" : ""}`}>{formatWhen(call.nextFollowUpAt)}</span>
          <ButtonLink href={`/enquiries/${call.id}`} className="min-h-10! px-4!">
            Open <span className="sr-only">{call.customerName}</span>
          </ButtonLink>
        </li>
      ))}
    </ul>
  );
}

function CallsToday({ followUps }: { followUps: Dashboard["followUps"] }) {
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
            <Link href="/enquiries" className="text-sm underline underline-offset-4">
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
            <CallRows calls={late} />
          </section>
        )}
        {later.length > 0 && (
          <section className={late.length > 0 ? "mt-4" : ""}>
            <h3>
              <Tag color="mist">Later today</Tag>
            </h3>
            <CallRows calls={later} />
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

const NextTrips = ({ trips }: { trips: Dashboard["trips"] }) => (
  <Panel title="Next trips" icon={CalendarDays}>
    {trips.length === 0 && <p className="rounded-box bg-band px-6 py-10 text-center text-sm text-muted">Booked trips show here.</p>}
    <ul className="-my-1 divide-y divide-line">
      {trips.map((trip) => (
        <li key={trip.id}>
          <Link href={`/quotes/${trip.id}`} className="group flex items-center gap-3 py-3">
            <DayTile date={trip.startDate} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium group-hover:underline">{trip.customerName}</span>
              <span className="block truncate text-sm text-muted">
                {trip.stops.map((stop) => `${stop.city}, ${plural(stop.nights, "night")}`).join(" then ")}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-muted group-hover:text-primary" />
          </Link>
        </li>
      ))}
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
  const [isAdding, setIsAdding] = useState(false);

  return (
    <DataView state={dashboard}>
      {(data) => (
        <>
          <header className="rounded-box bg-white p-5 shadow-card sm:p-6">
            <p className="mb-3 text-sm text-muted">{todayInWords()}</p>
            <h1 className="text-3xl leading-tight">
              {greeting()}, {user.name.split(" ")[0]}
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <p className="text-3xl leading-tight tracking-tight text-primary">
                {data.followUps.total === 0 ? "No calls left for today" : `You have ${plural(data.followUps.total, "call")} to make today`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => setIsAdding(true)}>
                  <Plus aria-hidden className="size-4" /> Add enquiry
                </Button>
                <ButtonLink href="/enquiries">See enquiries</ButtonLink>
                <ButtonLink href="/help">How it works</ButtonLink>
              </div>
            </div>
          </header>

          <div className="my-5 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            <Figure href="/enquiries" value={data.leads.thisMonth} label="new enquiries this month" />
            <Figure href="#calls" value={data.followUps.total} label="calls to make today" />
            <Figure href="/quotes" value={data.quotes.waiting} label="quotes waiting for an answer" />
            <Figure
              href="/quotes"
              value={formatRupees(data.quotes.wonValue)}
              label={`from ${plural(data.quotes.wonCount, "trip")} booked this month`}
            />
          </div>

          {user.isAdmin && <SetupSteps setup={data.setup} />}

          {/* Sales see only their work: who to call, and who travels soon. The charts are for an admin. */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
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
              <NextTrips trips={data.trips} />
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
