"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { ContactLinks } from "@/components/contact-links";
import { ActionsCell, Cell, DataView, Filters, PageHeader, Pager, SearchField, Table } from "@/components/list";
import { formatDate } from "@/lib/format";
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

  const customers = useApi<Page<Customer>>(`/customers?${new URLSearchParams({ search: query.search, page: String(query.page) })}`);

  return (
    <>
      <PageHeader title="Customers" description="A customer is added with their first enquiry." />

      <Filters>
        <SearchField
          aria-label="Search customers"
          placeholder="Name or phone number"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Filters>

      <DataView
        state={customers}
        isEmpty={(data) => data.total === 0}
        empty={query.search ? "No customer matches this search." : "No customers yet. Add an enquiry to create the first one."}
      >
        {(data) => (
          <>
            <Table head={["Name", "Phone", "Email", "Added", ""]}>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <Cell className="font-medium">
                    <Link href={`/customers/${row.id}`} className="flex items-center gap-3 hover:underline underline-offset-4">
                      <Avatar name={row.name} size="size-10 text-sm" />
                      {row.name}
                    </Link>
                  </Cell>
                  <Cell className="whitespace-nowrap">{row.phone}</Cell>
                  <Cell>{row.email ?? <span className="text-muted">Not set</span>}</Cell>
                  <Cell className="whitespace-nowrap">{formatDate(row.createdAt.slice(0, 10))}</Cell>
                  <ActionsCell>
                    <ContactLinks name={row.name} phone={row.phone} />
                  </ActionsCell>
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
