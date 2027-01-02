"use client";

import { Columns3, List, Plus, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { EnquiryBoard } from "@/components/enquiry-board";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, LookedAfterBy, NewForYou, StatusBadge } from "@/components/enquiry-parts";
import { GiveDialog } from "@/components/give-dialog";
import { useInbox } from "@/components/inbox";
import {
  Cell,
  DataView,
  Filters,
  FilterSelect,
  NoMatch,
  OpenCell,
  PageHeader,
  Pager,
  PersonCell,
  Row,
  SearchField,
  Segments,
  Table,
} from "@/components/list";
import { OwnFilter } from "@/components/own-filter";
import { useUser } from "@/components/user-context";
import { formatPhone, tripSummary } from "@/lib/format";
import { sources, statuses, type Enquiry, type Page, type Person } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useListQuery } from "@/lib/use-list-query";

const noFilters = { search: "", followUp: "", status: "", source: "", assignedTo: "" };

type View = "board" | "list";
const VIEW_KEY = "enquiries-view";

// Some browsers block storage. Then the board is shown, and nothing breaks.
function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "board";
  } catch {
    return "board";
  }
}

function saveView(view: View) {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Not important enough to tell the user
  }
}

const views = [
  { value: "board", label: "Columns", icon: Columns3 },
  { value: "list", label: "List", icon: List },
] as const;

type RowProps = { row: Enquiry; onGive?: () => void; isChosen: boolean; onChoose: () => void };

// Only an admin gives enquiries out, so only an admin gets "onGive" and the box to choose many
const EnquiryRow = ({ row, onGive, isChosen, onChoose }: RowProps) => (
  <Row href={`/enquiries/${row.id}`}>
    <PersonCell
      name={row.customerName}
      href={`/enquiries/${row.id}`}
      before={
        onGive && (
          // The label makes the small box easy to hit
          <label className="-my-2 -ml-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-box hover:bg-line/60">
            <input
              type="checkbox"
              checked={isChosen}
              onChange={onChoose}
              aria-label={`Choose ${row.customerName}`}
              className="size-5 accent-ink"
            />
          </label>
        )
      }
    >
      {formatPhone(row.customerPhone)}
      <span className="mt-1 block empty:hidden">
        <NewForYou enquiry={row} />
      </span>
    </PersonCell>
    <Cell className="@4xl/table:min-w-56">
      <span className="font-medium">{row.destination ?? "Trip not decided"}</span>
      <span className="block text-[0.8125rem] text-muted">{tripSummary(row)}</span>
    </Cell>
    <Cell onPhone="corner">
      <StatusBadge status={row.status} />
    </Cell>
    <Cell label="Next call:" className="whitespace-nowrap">
      <FollowUp enquiry={row} />
    </Cell>
    <Cell className="whitespace-nowrap">
      <LookedAfterBy enquiry={row} onGive={onGive} />
    </Cell>
    <OpenCell href={`/enquiries/${row.id}`} name={row.customerName} />
  </Row>
);

type ChosenBarProps = { count: number; total: number; onAll: () => void; onClear: () => void; onGive: () => void };

// Stays at the bottom of the screen while you choose
const ChosenBar = ({ count, total, onAll, onClear, onGive }: ChosenBarProps) => (
  <div className="sticky bottom-3 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-box bg-ink p-3 pl-5 text-white shadow-menu">
    <span className="mr-auto font-medium">{count} chosen</span>
    {count < total && (
      <button type="button" onClick={onAll} className="h-11 rounded-box px-4 text-sm font-medium hover:bg-white/10">
        Choose all {total}
      </button>
    )}
    <button type="button" onClick={onClear} className="h-11 rounded-box px-4 text-sm font-medium hover:bg-white/10">
      Cancel
    </button>
    <Button variant="primary" onClick={onGive}>
      <UserPlus aria-hidden className="size-4" /> Give to…
    </Button>
  </div>
);

export default function EnquiriesPage() {
  const router = useRouter();
  const me = useUser();
  const { filters, page, isFiltered, setFilters, setPage, clear } = useListQuery(noFilters);
  const [isAdding, setIsAdding] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [giving, setGiving] = useState<Enquiry[]>();
  const { waiting } = useInbox();
  const isOwn = !me.isAdmin && filters.assignedTo === "";
  const isGivingOut = me.isAdmin && filters.assignedTo === "nobody";
  const [chosenView, setView] = useState(readView);
  // The columns already show every status. A link to one status opens the list.
  // To give many enquiries out, a list is easier too.
  const view = filters.status || isGivingOut ? "list" : chosenView;

  // Only the filters that are set go to the API
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value && value !== "all"));
  if (isOwn) query.set("assignedTo", me.id);
  const boardQuery = query.toString();
  query.set("page", String(page));
  const enquiries = useApi<Page<Enquiry>>(view === "list" ? `/enquiries?${query}` : null);
  const people = useApi<Person[]>(me.isAdmin ? "/enquiries/people" : null);
  // A row that left the page is not chosen any more
  const picked = enquiries.data?.items.filter((row) => chosen.includes(row.id)) ?? [];

  function changeView(next: View) {
    setView(next);
    saveView(next);
    if (next === "board") setFilters({ status: "", ...(isGivingOut && { assignedTo: "" }) });
  }

  return (
    <>
      <PageHeader title="Enquiries" description="Press a name to see what to do next.">
        <Button variant="primary" onClick={() => setIsAdding(true)}>
          <Plus aria-hidden className="size-4" /> Add enquiry
        </Button>
      </PageHeader>

      <Filters>
        <Segments label="View" value={view} options={views} onChange={changeView} />
        <OwnFilter what="enquiries" value={filters.assignedTo} onChange={(assignedTo) => setFilters({ assignedTo })} />
        <FilterSelect
          aria-label="Which ones"
          className="max-sm:basis-28!"
          value={filters.followUp}
          onChange={(event) => setFilters({ followUp: event.target.value })}
        >
          <option value="">Newest first</option>
          <option value="due">Calls to make now</option>
        </FilterSelect>
        <SearchField
          label="Search enquiries"
          placeholder="Name or phone number"
          value={filters.search}
          onSearch={(search) => setFilters({ search })}
        />
        {view === "list" && (
          <FilterSelect aria-label="Status" value={filters.status} onChange={(event) => setFilters({ status: event.target.value })}>
            <option value="">Any status</option>
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
        )}
        <FilterSelect
          aria-label="Source"
          className="sm:max-w-40"
          value={filters.source}
          onChange={(event) => setFilters({ source: event.target.value })}
        >
          <option value="">From anywhere</option>
          {Object.entries(sources).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
        {me.isAdmin && (
          <FilterSelect
            aria-label="Looked after by"
            className="sm:max-w-42"
            value={filters.assignedTo}
            onChange={(event) => setFilters({ assignedTo: event.target.value })}
          >
            <option value="">All staff</option>
            <option value="nobody">Waiting for a person ({waiting})</option>
            <option value={me.id}>Only mine</option>
            {people.data
              ?.filter((person) => person.id !== me.id)
              .map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
          </FilterSelect>
        )}
        {isFiltered && (
          <Button variant="quiet" className="px-3!" onClick={clear}>
            Show all
          </Button>
        )}
      </Filters>

      {view === "board" ? (
        <EnquiryBoard query={boardQuery} onOpenLost={() => setFilters({ status: "lost" })} />
      ) : (
        <DataView
          state={enquiries}
          isEmpty={(data) => data.total === 0}
          empty={
            isGivingOut && !filters.search ? (
              "Well done. Every enquiry has a person."
            ) : isFiltered ? (
              <NoMatch what="enquiry" onClear={clear} onEverybody={isOwn ? () => setFilters({ assignedTo: "all" }) : undefined} />
            ) : isOwn ? (
              "You have no enquiries yet. An admin gives them to you. Press Add enquiry when a customer calls you."
            ) : (
              "No enquiries yet. Press Add enquiry when somebody calls."
            )
          }
        >
          {(data) => (
            <>
              <Table head={["Customer", "Trip", "Status", "Next call", "Looked after by", ""]}>
                {data.items.map((row) => (
                  <EnquiryRow
                    key={row.id}
                    row={row}
                    onGive={me.isAdmin ? () => setGiving([row]) : undefined}
                    isChosen={chosen.includes(row.id)}
                    onChoose={() => setChosen((old) => (old.includes(row.id) ? old.filter((id) => id !== row.id) : [...old, row.id]))}
                  />
                ))}
              </Table>
              <Pager {...data} onChange={setPage} />
              {picked.length > 0 && (
                <ChosenBar
                  count={picked.length}
                  total={data.items.length}
                  onAll={() => setChosen(data.items.map((row) => row.id))}
                  onClear={() => setChosen([])}
                  onGive={() => setGiving(picked)}
                />
              )}
            </>
          )}
        </DataView>
      )}

      {giving && (
        <GiveDialog
          enquiries={giving}
          onChanged={() => {
            setChosen([]);
            enquiries.reload();
            people.reload();
          }}
          onClose={() => setGiving(undefined)}
        />
      )}
      {isAdding && (
        <EnquiryDialog
          title="Add enquiry"
          onClose={() => setIsAdding(false)}
          onSaved={(enquiry) => router.push(`/enquiries/${enquiry.id}`)}
        />
      )}
    </>
  );
}
