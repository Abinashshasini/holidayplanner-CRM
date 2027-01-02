"use client";

import { ArrowRight, CalendarDays, Clock, UserPlus, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatWhen, isFollowUpDue, tripSummary } from "@/lib/format";
import { isNewFor, isWaiting } from "@/lib/sharing";
import { statuses, type Enquiry, type Page, type Status } from "@/lib/types";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { NewForYou, personName } from "./enquiry-parts";
import { GiveDialog } from "./give-dialog";
import { Skeleton } from "./list";
import { useToast } from "./toast";
import { useUser } from "./user-context";

// "todo" is written on the button of each card, so the next step is always clear
const columns: { status: Status; dot: string; todo: string }[] = [
  { status: "new", dot: "bg-primary", todo: "Call them" },
  { status: "contacted", dot: "bg-mist", todo: "Make a quote" },
  { status: "quoted", dot: "bg-ink", todo: "Ask for an answer" },
  { status: "won", dot: "bg-leaf", todo: "See the trip" },
];

// Nobody works on these, so they get one narrow strip and not a whole column
const LOST = "lost";
const allStatuses: Status[] = [...columns.map(({ status }) => status), LOST];

type CardProps = { enquiry: Enquiry; todo: string; onGive: () => void };

function Card({ enquiry, todo, onGive }: CardProps) {
  const me = useUser();
  const mustGive = me.isAdmin && isWaiting(enquiry);
  const isDue = isFollowUpDue(enquiry);
  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", enquiry.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className="relative rounded-box bg-white p-4 shadow-card outline-ink hover:outline-1"
    >
      {isNewFor(me.id, enquiry) && (
        <p className="mb-3">
          <NewForYou enquiry={enquiry} />
        </p>
      )}
      <div className="flex items-center gap-3">
        <Avatar name={enquiry.customerName} />
        {/* after:inset-0 makes the whole card one big link, which is easy to hit */}
        <Link
          href={`/enquiries/${enquiry.id}`}
          draggable={false}
          className="min-w-0 flex-1 truncate text-lg leading-tight font-medium after:absolute after:inset-0 after:rounded-box"
        >
          {enquiry.customerName}
        </Link>
      </div>
      <p className="mt-3">{enquiry.destination ?? "Trip not decided"}</p>
      <p className="mt-1 flex gap-1.5 text-sm text-muted">
        <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0" />
        {tripSummary(enquiry)}
      </p>
      {enquiry.nextFollowUpAt && (
        <p className={`mt-1 flex gap-1.5 text-sm ${isDue ? "font-medium text-late" : "text-muted"}`}>
          <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
          {isDue ? "Call was due: " : "Call: "}
          {formatWhen(enquiry.nextFollowUpAt)}
        </p>
      )}
      {/* Your own name on your own card says nothing new */}
      {enquiry.assignedTo !== me.id && (
        <p className={`mt-1 flex gap-1.5 text-sm ${mustGive ? "font-medium text-primary-dark" : "text-muted"}`}>
          <UserRound aria-hidden className="mt-0.5 size-4 shrink-0" />
          {personName(enquiry)}
        </p>
      )}
      {mustGive ? (
        // "relative" puts it above the link that covers the card
        <Button onClick={onGive} className="relative mt-4 min-h-10! w-full justify-between! border-primary! px-4! text-primary-dark!">
          Give to… <UserPlus aria-hidden className="size-4" />
          <span className="sr-only"> someone: {enquiry.customerName}</span>
        </Button>
      ) : (
        <p aria-hidden className="mt-4 flex h-10 items-center justify-between rounded-box bg-band px-4 text-sm font-medium">
          {todo}
          <ArrowRight className="size-4" />
        </p>
      )}
    </article>
  );
}

type Board = { items: Enquiry[]; totals: Record<Status, number> };

// Loads the columns together, so the board appears at once. Of the lost ones, only the number is needed.
function useBoard(query: string) {
  const toast = useToast();
  const [board, setBoard] = useState<Board>();
  const [error, setError] = useState<string>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const load = (status: Status) => {
      const params = new URLSearchParams(query);
      params.set("status", status);
      params.set("limit", status === LOST ? "1" : "50");
      return api<Page<Enquiry>>(`/enquiries?${params}`);
    };
    Promise.all(allStatuses.map(load)).then(
      (pages) => {
        if (!isCurrent) return;
        const totals = Object.fromEntries(allStatuses.map((status, i) => [status, pages[i].total])) as Board["totals"];
        setBoard({ items: pages.flatMap((page) => page.items), totals });
        setError(undefined);
      },
      (err: Error) => isCurrent && setError(err.message),
    );
    return () => {
      isCurrent = false;
    };
  }, [query, version]);

  function place(id: string, from: Status, to: Status) {
    setBoard(
      (old) =>
        old && {
          items: old.items.map((item) => (item.id === id ? { ...item, status: to } : item)),
          totals: { ...old.totals, [from]: old.totals[from] - 1, [to]: old.totals[to] + 1 },
        },
    );
  }

  // The card moves at once. If the API refuses, it goes back.
  async function change(id: string, from: Status, to: Status) {
    setError(undefined);
    place(id, from, to);
    try {
      await api(`/enquiries/${id}`, { method: "PATCH", body: { status: to } });
      return true;
    } catch (err) {
      place(id, to, from);
      setError(err instanceof Error ? err.message : "Something went wrong");
      return false;
    }
  }

  async function move(id: string, to: Status) {
    const enquiry = board?.items.find((item) => item.id === id);
    if (!enquiry || enquiry.status === to) return;
    const from = enquiry.status;
    if (await change(id, from, to)) toast(`${enquiry.customerName} moved to ${statuses[to]}`, () => change(id, to, from));
  }

  return { board, error, move, reload: () => setVersion((old) => old + 1) };
}

// "query" holds the filters, without a status
export function EnquiryBoard({ query, onOpenLost }: { query: string; onOpenLost: () => void }) {
  const me = useUser();
  const { board, error, move, reload } = useBoard(query);
  const [over, setOver] = useState<Status>();
  const [giving, setGiving] = useState<Enquiry>();

  // A card can be dropped here, and then it gets this status
  const dropZone = (status: Status) => ({
    onDragOver: (event: React.DragEvent) => {
      event.preventDefault(); // without this, the browser does not allow a drop
      setOver(status);
    },
    onDragLeave: (event: React.DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined);
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      setOver(undefined);
      move(event.dataTransfer.getData("text/plain"), status);
    },
  });
  const background = (status: Status) => (over === status ? "bg-primary-soft" : "bg-track");

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded-box bg-danger-soft px-5 py-3 font-medium text-danger">
          {error}
        </p>
      )}
      <div className="-mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pt-px pb-10 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {columns.map(({ status, dot, todo }) => {
          const inColumn = board?.items.filter((item) => item.status === status) ?? [];
          const isFirst = (item: Enquiry) => isNewFor(me.id, item) || (me.isAdmin && isWaiting(item));
          // What needs you comes first. The rest stays as it was.
          const cards = [...inColumn.filter(isFirst), ...inColumn.filter((item) => !isFirst(item))];
          const hidden = (board?.totals[status] ?? 0) - cards.length;
          return (
            <section
              key={status}
              aria-label={statuses[status]}
              {...dropZone(status)}
              className={`w-[82vw] max-w-72 shrink-0 snap-start rounded-box p-2 transition-colors lg:w-auto lg:max-w-none lg:min-w-52 lg:flex-1 ${background(status)}`}
            >
              <h2 className="flex items-center gap-2 px-3 pt-2 pb-3 text-base font-semibold">
                <span aria-hidden className={`size-2 rounded-full ${dot}`} />
                {statuses[status]}
                {board && (
                  <span className="ml-auto grid h-7 min-w-7 place-items-center rounded-full bg-white px-2 text-sm tracking-normal tabular-nums">
                    {board.totals[status]}
                  </span>
                )}
              </h2>
              <div className="min-h-40 space-y-2">
                {!board && !error && <Skeleton className="h-36" />}
                {cards.map((enquiry) => (
                  <Card key={enquiry.id} enquiry={enquiry} todo={todo} onGive={() => setGiving(enquiry)} />
                ))}
                {board && cards.length === 0 && (
                  <p className="rounded-box border border-dashed border-field px-3 py-10 text-center text-sm text-muted">Nobody here</p>
                )}
                {hidden > 0 && <p className="text-center text-sm text-muted">{hidden} more in the list</p>}
              </div>
            </section>
          );
        })}
        <button
          type="button"
          onClick={onOpenLost}
          aria-label={`${statuses.lost}: ${board?.totals.lost ?? 0}. Open the list`}
          title="Open the list. Or drop a card here."
          {...dropZone(LOST)}
          className={`flex w-12 shrink-0 snap-start flex-col items-center gap-3 rounded-box py-3 outline-ink transition-colors hover:outline-1 ${background(LOST)}`}
        >
          {board && (
            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-white px-2 text-sm font-semibold tabular-nums">
              {board.totals.lost}
            </span>
          )}
          <span className="font-semibold [writing-mode:vertical-rl]">{statuses.lost}</span>
        </button>
      </div>
      {giving && <GiveDialog enquiries={[giving]} onChanged={reload} onClose={() => setGiving(undefined)} />}
    </>
  );
}
