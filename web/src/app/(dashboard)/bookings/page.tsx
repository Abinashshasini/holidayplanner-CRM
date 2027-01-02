"use client";

import { BookingTag } from "@/components/bookings/booking-tag";
import {
  Cell,
  DataView,
  Filters,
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
import { bookingNumber, bookingStep } from "@/lib/booking";
import { cityNames, formatDate, formatPhone, formatRupees, plural } from "@/lib/format";
import type { BookingRow, Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useListQuery } from "@/lib/use-list-query";

const Rows = ({ rows }: { rows: BookingRow[] }) => (
  <Table head={["Customer", "Trip", "Money", "Booking", "What to do now", ""]}>
    {rows.map((row) => {
      const href = `/bookings/${row.id}`;
      return (
        <Row key={row.id} href={href}>
          <PersonCell name={row.guestName} href={href}>
            {formatPhone(row.customerPhone)}
          </PersonCell>
          <Cell className="@4xl/table:min-w-52">
            <span className="block font-medium">
              {formatDate(row.startDate)}, {plural(row.nights, "night")}
            </span>
            <span className="block text-[0.8125rem] text-muted">{cityNames(row.stops).join(" then ")}</span>
          </Cell>
          <Cell className="whitespace-nowrap tabular-nums">
            <span className="font-medium @4xl/table:block">{formatRupees(row.total)}</span>{" "}
            <span className="text-[0.8125rem] text-muted">
              {row.paid >= row.total ? "Paid in full" : row.paid > 0 ? `${formatRupees(row.total - row.paid)} to pay` : "Nothing paid yet"}
            </span>
          </Cell>
          <Cell className="whitespace-nowrap @max-4xl/table:text-[0.8125rem] @max-4xl/table:text-muted">
            <span className="@4xl/table:block">{bookingNumber(row)}</span>
            <span className="@4xl/table:hidden">, </span>
            <span className="text-[0.8125rem] text-muted">{formatDate(row.bookedOn)}</span>
          </Cell>
          <Cell onPhone="corner">
            <BookingTag step={bookingStep(row)} />
          </Cell>
          <OpenCell href={href} name={bookingNumber(row)} />
        </Row>
      );
    })}
  </Table>
);

const lists = [
  { value: "upcoming", label: "Coming up" },
  { value: "past", label: "Finished" },
  { value: "cancelled", label: "Cancelled" },
] as const;
type Show = (typeof lists)[number]["value"];

const empty: Record<Show, string> = {
  upcoming: "No trips coming up. When a customer says yes to a quote, the booking shows here.",
  past: "No finished trips yet.",
  cancelled: "No cancelled bookings.",
};

export default function BookingsPage() {
  const { filters, page, setFilters, setPage } = useListQuery({ search: "", show: "upcoming", staff: "" });
  const me = useUser();
  const isOwn = !me.isAdmin && filters.staff === "";
  const show = lists.find((list) => list.value === filters.show)?.value ?? "upcoming";
  const params = new URLSearchParams({ show, page: String(page) });
  if (filters.search) params.set("search", filters.search);
  if (isOwn) params.set("assignedTo", me.id);
  const bookings = useApi<Page<BookingRow>>(`/bookings?${params}`);

  return (
    <>
      <PageHeader title="Bookings" description="Trips the customer said yes to. The next trip is on top." />
      <Filters>
        <Segments label="Which bookings" value={show} options={lists} onChange={(next) => setFilters({ show: next })} />
        <OwnFilter what="bookings" value={filters.staff} onChange={(staff) => setFilters({ staff })} />
        <SearchField
          label="Search bookings"
          placeholder="Customer or booking number"
          value={filters.search}
          onSearch={(search) => setFilters({ search })}
        />
      </Filters>
      <DataView
        state={bookings}
        isEmpty={(data) => data.total === 0}
        empty={
          filters.search ? (
            <NoMatch
              what="booking"
              onClear={() => setFilters({ search: "" })}
              onEverybody={isOwn ? () => setFilters({ staff: "all" }) : undefined}
            />
          ) : (
            empty[show]
          )
        }
      >
        {(data) => (
          <>
            <Rows rows={data.items} />
            <Pager {...data} onChange={setPage} />
          </>
        )}
      </DataView>
    </>
  );
}
