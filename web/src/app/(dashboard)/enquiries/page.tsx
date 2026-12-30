"use client";

import { ArrowRight, Columns3, List, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button, ButtonLink } from "@/components/button";
import { EnquiryBoard } from "@/components/enquiry-board";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, StatusBadge } from "@/components/enquiry-parts";
import { ActionsCell, Cell, DataView, Filters, FilterSelect, PageHeader, Pager, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { tripSummary } from "@/lib/format";
import { sources, statuses, type Enquiry, type Page, type User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const noFilters = { followUp: "", status: "", source: "", assignedTo: "" };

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

function EnquiryRow({ row }: { row: Enquiry }) {
  return (
    <tr>
      <Cell>
        <div className="flex items-center gap-3">
          <Avatar name={row.customerName} size="size-10 text-sm" />
          <div>
            <Link href={`/enquiries/${row.id}`} className="font-medium underline-offset-4 hover:underline">
              {row.customerName}
            </Link>
            <span className="block text-sm text-muted">{row.customerPhone}</span>
          </div>
        </div>
      </Cell>
      <Cell className="min-w-56">
        <span className="font-medium">{row.destination ?? "Trip not decided"}</span>
        <span className="block text-sm text-muted">{tripSummary(row)}</span>
      </Cell>
      <Cell>
        <StatusBadge status={row.status} />
      </Cell>
      <Cell className="whitespace-nowrap">
        <FollowUp enquiry={row} />
      </Cell>
      <Cell className="whitespace-nowrap">{row.assignedToName ?? <span className="text-muted">Nobody yet</span>}</Cell>
      <ActionsCell>
        <ButtonLink href={`/enquiries/${row.id}`} variant="quiet" className="min-h-10! px-4!">
          Open <ArrowRight aria-hidden className="size-4" />
        </ButtonLink>
      </ActionsCell>
    </tr>
  );
}

export default function EnquiriesPage() {
  const router = useRouter();
  const me = useUser();
  const [filters, setFilters] = useState(noFilters);
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [view, setView] = useState(readView);

  // Only the filters that are set go into the URL
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  // The board shows every status side by side, so it has no status filter
  const boardQuery = new URLSearchParams(query);
  boardQuery.delete("status");
  query.set("page", String(page));
  const enquiries = useApi<Page<Enquiry>>(view === "list" ? `/enquiries?${query}` : null);
  const users = useApi<User[]>(me.isAdmin ? "/users" : null); // sales cannot read users

  function setFilter(name: keyof typeof noFilters, value: string) {
    setFilters({ ...filters, [name]: value });
    setPage(1);
  }

  return (
    <>
      <PageHeader title="Enquiries" description={view === "board" ? "Press a name to see what to do next." : undefined}>
        <Button variant="primary" onClick={() => setIsAdding(true)}>
          <Plus aria-hidden className="size-4" /> Add enquiry
        </Button>
      </PageHeader>

      <Filters>
        <div role="group" aria-label="View" className="flex rounded-box border border-field bg-white p-1">
          {views.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => {
                setView(value);
                saveView(value);
              }}
              className={`flex h-8.5 items-center gap-1.5 rounded-box px-3.5 text-sm font-medium ${view === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </button>
          ))}
        </div>
        <FilterSelect aria-label="Which ones" value={filters.followUp} onChange={(e) => setFilter("followUp", e.target.value)}>
          <option value="">All, newest first</option>
          <option value="due">Calls to make now</option>
        </FilterSelect>
        {view === "list" && (
          <FilterSelect aria-label="Status" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
            <option value="">Any status</option>
            {Object.entries(statuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
        )}
        <FilterSelect aria-label="Source" value={filters.source} onChange={(e) => setFilter("source", e.target.value)}>
          <option value="">From anywhere</option>
          {Object.entries(sources).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect aria-label="Looked after by" value={filters.assignedTo} onChange={(e) => setFilter("assignedTo", e.target.value)}>
          <option value="">All staff</option>
          <option value={me.id}>Only mine</option>
          {users.data
            ?.filter((user) => user.id !== me.id)
            .map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
        </FilterSelect>
      </Filters>

      {view === "board" ? (
        <EnquiryBoard query={boardQuery.toString()} />
      ) : (
        <DataView state={enquiries} isEmpty={(data) => data.total === 0} empty="No enquiries match.">
          {(data) => (
            <>
              <Table head={["Customer", "Trip", "Status", "Next call", "Looked after by", ""]}>
                {data.items.map((row) => (
                  <EnquiryRow key={row.id} row={row} />
                ))}
              </Table>
              <Pager {...data} onChange={setPage} />
            </>
          )}
        </DataView>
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
