"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/button";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, StatusBadge } from "@/components/enquiry-parts";
import { ActionsCell, Cell, DataView, Filters, FilterSelect, PageHeader, Pager, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { formatRupees, tripSummary } from "@/lib/format";
import { sources, statuses, type Enquiry, type Page, type User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const noFilters = { followUp: "", status: "", source: "", assignedTo: "" };

export default function EnquiriesPage() {
  const me = useUser();
  const [filters, setFilters] = useState(noFilters);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Enquiry | "new" | null>(null);

  // Only the filters that are set go into the URL
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  query.set("page", String(page));
  const enquiries = useApi<Page<Enquiry>>(`/enquiries?${query}`);
  const users = useApi<User[]>(me.isAdmin ? "/users" : null); // sales cannot read users

  function setFilter(name: keyof typeof noFilters, value: string) {
    setFilters({ ...filters, [name]: value });
    setPage(1);
  }

  const enquiry = editing === "new" ? undefined : (editing ?? undefined);

  return (
    <>
      <PageHeader title="Enquiries">
        <Button variant="primary" onClick={() => setEditing("new")}>
          Add enquiry
        </Button>
      </PageHeader>

      <Filters>
        <FilterSelect aria-label="Follow-up" value={filters.followUp} onChange={(e) => setFilter("followUp", e.target.value)}>
          <option value="">All, newest first</option>
          <option value="due">Follow-ups due now</option>
        </FilterSelect>
        <FilterSelect aria-label="Status" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">Any status</option>
          {Object.entries(statuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect aria-label="Source" value={filters.source} onChange={(e) => setFilter("source", e.target.value)}>
          <option value="">Any source</option>
          {Object.entries(sources).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect aria-label="Assigned to" value={filters.assignedTo} onChange={(e) => setFilter("assignedTo", e.target.value)}>
          <option value="">Assigned to anyone</option>
          <option value={me.id}>Assigned to me</option>
          {users.data
            ?.filter((user) => user.id !== me.id)
            .map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
        </FilterSelect>
      </Filters>

      <DataView state={enquiries} isEmpty={(data) => data.total === 0} empty="No enquiries match.">
        {(data) => (
          <>
            <Table head={["Customer", "Trip", "Status", "Next follow-up", "Assigned to", ""]}>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Cell>
                    <Link href={`/customers/${row.customerId}`} className="font-semibold text-lagoon underline-offset-4 hover:underline">
                      {row.customerName}
                    </Link>
                    <span className="block text-muted">{row.customerPhone}</span>
                  </Cell>
                  <Cell className="min-w-52">
                    <span className="font-medium">{row.destination ?? "Destination not set"}</span>
                    <span className="block text-muted">{tripSummary(row)}</span>
                    {row.budget && <span className="block text-muted">Budget {formatRupees(row.budget)}</span>}
                  </Cell>
                  <Cell>
                    <StatusBadge status={row.status} />
                    <span className="mt-1 block text-xs text-muted">{sources[row.source]}</span>
                  </Cell>
                  <Cell className="whitespace-nowrap">
                    <FollowUp enquiry={row} />
                  </Cell>
                  <Cell>{row.assignedToName ?? <span className="text-muted">Nobody</span>}</Cell>
                  <ActionsCell>
                    <Button variant="quiet" onClick={() => setEditing(row)}>Edit</Button>
                  </ActionsCell>
                </tr>
              ))}
            </Table>
            <Pager {...data} onChange={setPage} />
          </>
        )}
      </DataView>

      {editing && (
        <EnquiryDialog
          title={enquiry ? `Enquiry from ${enquiry.customerName}` : "Add enquiry"}
          enquiry={enquiry}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            enquiries.reload();
          }}
        />
      )}
    </>
  );
}
