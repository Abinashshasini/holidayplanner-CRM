"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/button";
import { Cell, DataView, Filters, FilterSelect, NoMatch, OpenCell, PageHeader, Row, SearchField, Stars, Table } from "@/components/list";
import { Tag } from "@/components/tag";
import { useUser } from "@/components/user-context";
import { matches } from "@/lib/find";
import { formatRupees, plural } from "@/lib/format";
import type { City, Hotel } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useListQuery } from "@/lib/use-list-query";
import { HotelDialog } from "./hotel-dialog";

const groups: Record<string, { label: string; test: (hotel: Hotel) => boolean }> = {
  noPrices: { label: "No room prices", test: (hotel) => !hotel.hasRates && hotel.isActive },
  refresh: { label: "Has refreshment rooms", test: (hotel) => hotel.offersRefresh },
  inUse: { label: "In use", test: (hotel) => hotel.isActive },
  off: { label: "Not in use", test: (hotel) => !hotel.isActive },
};

export default function HotelsPage() {
  const { isAdmin } = useUser();
  const { filters, setFilters, clear } = useListQuery({ search: "", city: "", group: "" });
  const [isAdding, setIsAdding] = useState(false);
  const cities = useApi<City[]>("/cities");
  const hotels = useApi<Hotel[]>("/hotels");

  const shown = (rows: Hotel[]) =>
    rows.filter(
      (hotel) =>
        (!filters.city || hotel.cityId === filters.city) &&
        (groups[filters.group]?.test(hotel) ?? true) &&
        matches(`${hotel.name} ${hotel.city}`, filters.search),
    );
  const withoutPrices = hotels.data?.filter(groups.noPrices.test).length ?? 0;

  return (
    <>
      <PageHeader title="Hotels" description="Open a hotel to see its details and room prices.">
        {isAdmin && (
          <Button variant="primary" disabled={!cities.data} onClick={() => setIsAdding(true)}>
            <Plus aria-hidden className="size-4" /> Add hotel
          </Button>
        )}
      </PageHeader>

      <Filters>
        <SearchField
          label="Search hotels"
          placeholder="Hotel or city"
          value={filters.search}
          onSearch={(search) => setFilters({ search })}
        />
        <FilterSelect aria-label="City" value={filters.city} onChange={(event) => setFilters({ city: event.target.value })}>
          <option value="">All cities</option>
          {cities.data?.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect aria-label="Which hotels" value={filters.group} onChange={(event) => setFilters({ group: event.target.value })}>
          <option value="">All hotels</option>
          {Object.entries(groups).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
      </Filters>

      {isAdmin && withoutPrices > 0 && filters.group !== "noPrices" && (
        <p className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-box bg-sand-soft px-5 py-2 text-sm text-sand-ink">
          <span className="mr-auto py-2">
            {plural(withoutPrices, "hotel")} {withoutPrices === 1 ? "has" : "have"} no room prices, so nobody can choose{" "}
            {withoutPrices === 1 ? "it" : "them"} in a quote.
          </span>
          <button
            type="button"
            onClick={() => setFilters({ group: "noPrices" })}
            className="min-h-10 font-medium underline underline-offset-4"
          >
            Show {withoutPrices === 1 ? "it" : "them"}
          </button>
        </p>
      )}

      <DataView
        state={hotels}
        isEmpty={(rows) => shown(rows).length === 0}
        empty={hotels.data?.length === 0 ? "No hotels yet. Add the first one." : <NoMatch what="hotel" onClear={clear} />}
      >
        {(rows) => (
          <>
            <Table head={["Hotel", "City", "Stars", "Room prices", ...(isAdmin ? ["Our margin, per room and night"] : []), ""]}>
              {shown(rows).map((row) => (
                <Row key={row.id} href={`/hotels/${row.id}`}>
                  <Cell>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Link href={`/hotels/${row.id}`} className="font-medium underline-offset-4 group-hover:underline">
                        {row.name}
                      </Link>
                      {/* Only what is special gets a tag. "In use" on every row says nothing. */}
                      {!row.isActive && <Tag>Not in use</Tag>}
                      {row.offersRefresh && <Tag color="mist">Refreshment room</Tag>}
                    </span>
                  </Cell>
                  <Cell>{row.city}</Cell>
                  <Cell onPhone="corner">
                    <Stars count={row.stars} />
                  </Cell>
                  <Cell onPhone={row.hasRates ? "hide" : undefined}>{row.hasRates ? "Ready" : <Tag color="sand">No prices yet</Tag>}</Cell>
                  {isAdmin && (
                    <Cell label="Our margin:" onPhone={row.margin ? undefined : "hide"} className="tabular-nums">
                      {row.margin ? formatRupees(row.margin) : <span className="text-muted">None</span>}
                    </Cell>
                  )}
                  <OpenCell href={`/hotels/${row.id}`} name={row.name} />
                </Row>
              ))}
            </Table>
            <p className="mt-4 text-sm text-muted">{plural(shown(rows).length, "hotel")}</p>
          </>
        )}
      </DataView>

      {isAdding && (
        <HotelDialog
          hotel={null}
          cities={cities.data ?? []}
          onClose={() => setIsAdding(false)}
          onSaved={() => {
            setIsAdding(false);
            hotels.reload();
          }}
        />
      )}
    </>
  );
}
