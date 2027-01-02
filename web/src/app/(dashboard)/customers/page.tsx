"use client";

import { ContactLinks } from "@/components/contact-links";
import {
  ActionsCell,
  Cell,
  DataView,
  Filters,
  NoMatch,
  OpenButton,
  PageHeader,
  Pager,
  PersonCell,
  Row,
  SearchField,
  Table,
} from "@/components/list";
import { formatDate, formatPhone } from "@/lib/format";
import type { Customer, Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useListQuery } from "@/lib/use-list-query";

export default function CustomersPage() {
  const { filters, page, setFilters, setPage, clear } = useListQuery({ search: "" });
  const customers = useApi<Page<Customer>>(`/customers?${new URLSearchParams({ search: filters.search, page: String(page) })}`);

  return (
    <>
      <PageHeader title="Customers" description="A customer is added with their first enquiry." />

      <Filters>
        <SearchField
          label="Search customers"
          placeholder="Name or phone number"
          value={filters.search}
          onSearch={(search) => setFilters({ search })}
        />
      </Filters>

      <DataView
        state={customers}
        isEmpty={(data) => data.total === 0}
        empty={filters.search ? <NoMatch what="customer" onClear={clear} /> : "No customers yet. Add an enquiry to create the first one."}
      >
        {(data) => (
          <>
            <Table head={["Customer", "Phone", "Added", ""]}>
              {data.items.map((row) => (
                <Row key={row.id} href={`/customers/${row.id}`}>
                  <PersonCell name={row.name} href={`/customers/${row.id}`}>
                    <span className="block @4xl/table:hidden">{formatPhone(row.phone)}</span>
                    {row.email}
                  </PersonCell>
                  <Cell onPhone="hide" className="whitespace-nowrap">
                    {formatPhone(row.phone)}
                  </Cell>
                  <Cell onPhone="hide" className="whitespace-nowrap">
                    {formatDate(row.createdAt.slice(0, 10))}
                  </Cell>
                  <ActionsCell>
                    <ContactLinks name={row.name} phone={row.phone} />
                    <OpenButton href={`/customers/${row.id}`} name={row.name} />
                  </ActionsCell>
                </Row>
              ))}
            </Table>
            <Pager {...data} onChange={setPage} />
          </>
        )}
      </DataView>
    </>
  );
}
