"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cell, DataView, Filters, PageHeader, Pager, Table } from "@/components/list";
import { formatDateTime } from "@/lib/format";
import type { Customer, Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CustomersPage() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState({ search: "", page: 1 });

  // Wait until typing stops, so there is one request and not one per letter
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((old) => (old.search === text ? old : { search: text, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const customers = useApi<Page<Customer>>(
    `/customers?${new URLSearchParams({ search: query.search, page: String(query.page) })}`,
  );

  return (
    <>
      <PageHeader title="Customers" description="A customer is added with their first enquiry." />

      <Filters>
        <input
          type="search"
          aria-label="Search customers"
          placeholder="Name or phone number"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-9 w-full max-w-xs rounded-md border border-line bg-white px-3 py-1.5 text-sm"
        />
      </Filters>

      <DataView
        state={customers}
        isEmpty={(data) => data.total === 0}
        empty={query.search ? "No customer matches this search." : "No customers yet. Add an enquiry to create the first one."}
      >
        {(data) => (
          <>
            <Table head={["Name", "Phone", "Email", "Added"]}>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Cell className="font-semibold">
                    <Link href={`/customers/${row.id}`} className="text-lagoon underline-offset-4 hover:underline">
                      {row.name}
                    </Link>
                  </Cell>
                  <Cell>{row.phone}</Cell>
                  <Cell>{row.email ?? <span className="text-muted">Not set</span>}</Cell>
                  <Cell className="whitespace-nowrap">{formatDateTime(row.createdAt)}</Cell>
                </tr>
              ))}
            </Table>
            <Pager {...data} onChange={(page) => setQuery({ ...query, page })} />
          </>
        )}
      </DataView>
    </>
  );
}
