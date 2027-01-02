"use client";

import { DataView, Filters, FilterSelect, NoMatch, PageHeader, Pager, SearchField } from "@/components/list";
import { OwnFilter } from "@/components/own-filter";
import { QuoteTable } from "@/components/quote-parts";
import { useUser } from "@/components/user-context";
import { quoteStatuses, type Page, type QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useListQuery } from "@/lib/use-list-query";

export default function QuotesPage() {
  const { filters, page, isFiltered, setFilters, setPage, clear } = useListQuery({ search: "", status: "", staff: "" });
  const me = useUser();
  const isOwn = !me.isAdmin && filters.staff === "";
  const params = new URLSearchParams({ page: String(page) });
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (isOwn) params.set("assignedTo", me.id);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?${params}`);

  return (
    <>
      <PageHeader title="Quotes" description="The newest is on top." />
      <Filters>
        <OwnFilter what="quotes" value={filters.staff} onChange={(staff) => setFilters({ staff })} />
        <SearchField
          label="Search quotes"
          placeholder="Customer or quote number"
          value={filters.search}
          onSearch={(search) => setFilters({ search })}
        />
        <FilterSelect aria-label="Status" value={filters.status} onChange={(event) => setFilters({ status: event.target.value })}>
          <option value="">Any status</option>
          {Object.entries(quoteStatuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
      </Filters>
      <DataView
        state={quotes}
        isEmpty={(data) => data.total === 0}
        empty={
          isFiltered ? (
            <NoMatch what="quote" onClear={clear} onEverybody={isOwn ? () => setFilters({ staff: "all" }) : undefined} />
          ) : (
            "No quotes yet. Open an enquiry and press Make quote."
          )
        }
      >
        {(data) => (
          <>
            <QuoteTable rows={data.items} />
            <Pager {...data} onChange={setPage} />
          </>
        )}
      </DataView>
    </>
  );
}
