"use client";

import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatWhen, isFollowUpDue, tripSummary } from "@/lib/format";
import { statuses, type Enquiry, type Page, type Status } from "@/lib/types";
import { Avatar } from "./avatar";
import { Skeleton } from "./list";
import { useToast } from "./toast";

// "todo" is written on the button of each card, so the next step is always clear
const columns: { status: Status; dot: string; todo: string }[] = [
  { status: "new", dot: "bg-primary", todo: "Call them" },
  { status: "contacted", dot: "bg-mist", todo: "Make a quote" },
  { status: "quoted", dot: "bg-ink", todo: "Ask for an answer" },
  { status: "won", dot: "bg-leaf", todo: "See the trip" },
  { status: "lost", dot: "bg-field", todo: "Open" },
];

function Card({ enquiry, todo }: { enquiry: Enquiry; todo: string }) {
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
      <p aria-hidden className="mt-4 flex h-10 items-center justify-between rounded-box bg-band px-4 text-sm font-medium">
        {todo}
        <ArrowRight className="size-4" />
      </p>
    </article>
  );
}

type Board = { items: Enquiry[]; totals: Record<Status, number> };

// Loads the five columns together, so the board appears at once
function useBoard(query: string) {
  const toast = useToast();
  const [board, setBoard] = useState<Board>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let isCurrent = true;
    Promise.all(columns.map(({ status }) => api<Page<Enquiry>>(`/enquiries?${new URLSearchParams(query)}&status=${status}&limit=50`))).then(
      (pages) => {
        if (!isCurrent) return;
        const totals = Object.fromEntries(columns.map(({ status }, i) => [status, pages[i].total])) as Board["totals"];
        setBoard({ items: pages.flatMap((page) => page.items), totals });
        setError(undefined);
      },
      (err: Error) => isCurrent && setError(err.message),
    );
    return () => {
      isCurrent = false;
    };
  }, [query]);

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

  return { board, error, move };
}

// "query" holds the filters, without a status
export function EnquiryBoard({ query }: { query: string }) {
  const { board, error, move } = useBoard(query);
  const [over, setOver] = useState<Status>();

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded-box bg-danger-soft px-5 py-3 font-medium text-danger">
          {error}
        </p>
      )}
      <div className="-mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pb-10 sm:-mx-6 sm:scroll-px-6 sm:px-6 2xl:mx-0 2xl:px-0">
        {columns.map(({ status, dot, todo }) => {
          const cards = board?.items.filter((item) => item.status === status) ?? [];
          const hidden = (board?.totals[status] ?? 0) - cards.length;
          return (
            <section
              key={status}
              aria-label={statuses[status]}
              onDragOver={(event) => {
                event.preventDefault(); // without this, the browser does not allow a drop
                setOver(status);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setOver(undefined);
                move(event.dataTransfer.getData("text/plain"), status);
              }}
              className={`w-72 shrink-0 snap-start rounded-box p-2 transition-colors 2xl:w-auto 2xl:min-w-0 2xl:flex-1 ${over === status ? "bg-primary-soft" : "bg-track"}`}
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
                  <Card key={enquiry.id} enquiry={enquiry} todo={todo} />
                ))}
                {board && cards.length === 0 && (
                  <p className="rounded-box border border-dashed border-field px-3 py-10 text-center text-sm text-muted">Nobody here</p>
                )}
                {hidden > 0 && <p className="text-center text-sm text-muted">{hidden} more in the list</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
