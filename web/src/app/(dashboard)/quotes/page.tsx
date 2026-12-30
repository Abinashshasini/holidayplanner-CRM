"use client";

import { useEffect, useState } from "react";
import { DataView, Filters, FilterSelect, PageHeader, Pager, SearchField } from "@/components/list";
import { QuoteTable } from "@/components/quote-parts";
import { quoteStatuses, type Page, type QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function QuotesPage() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState({ search: "", status: "", page: 1 });

  // Wait until typing stops, so there is one request and not one per letter
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((old) => (old.search === text ? old : { ...old, search: text, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const params = new URLSearchParams({ page: String(query.page) });
  if (query.search) params.set("search", query.search);
  if (query.status) params.set("status", query.status);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?${params}`);

  return (
    <>
      <PageHeader title="Quotes" description="Newest first. Press a quote to open it." />
      <Filters>
        <SearchField
          aria-label="Search quotes"
          placeholder="Customer or quote number"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <FilterSelect aria-label="Status" value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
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
        empty={query.search || query.status ? "No quote matches." : "No quotes yet. Open an enquiry and press Make quote."}
      >
        {(data) => (
          <>
            <QuoteTable rows={data.items} />
            <Pager {...data} onChange={(page) => setQuery({ ...query, page })} />
          </>
        )}
      </DataView>
    </>
  );
}
