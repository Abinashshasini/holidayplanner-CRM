"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/button";
import { ActiveBadge, Cell, DataView, Filters, FilterSelect, PageHeader, Table } from "@/components/list";
import { useUser } from "@/components/user-context";
import { formatRupees } from "@/lib/format";
import type { City, Hotel } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { HotelDialog } from "./hotel-dialog";

export default function HotelsPage() {
  const { isAdmin } = useUser();
  const [filters, setFilters] = useState({ cityId: "", isActive: "", offersRefresh: "" });
  const [isAdding, setIsAdding] = useState(false);

  // Only the filters that are set go into the URL
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  const cities = useApi<City[]>("/cities");
  const hotels = useApi<Hotel[]>(`/hotels?${query}`);

  return (
    <>
      <PageHeader title="Hotels" description="Open a hotel to see its details and room rates.">
        {isAdmin && (
          <Button variant="primary" disabled={!cities.data} onClick={() => setIsAdding(true)}>
            Add hotel
          </Button>
        )}
      </PageHeader>

      <Filters>
        <FilterSelect aria-label="City" value={filters.cityId} onChange={(e) => setFilters({ ...filters, cityId: e.target.value })}>
          <option value="">All cities</option>
          {cities.data?.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect aria-label="Active" value={filters.isActive} onChange={(e) => setFilters({ ...filters, isActive: e.target.value })}>
          <option value="">Active and off</option>
          <option value="true">Active only</option>
          <option value="false">Off only</option>
        </FilterSelect>
        <FilterSelect aria-label="Refresh" value={filters.offersRefresh} onChange={(e) => setFilters({ ...filters, offersRefresh: e.target.value })}>
          <option value="">With or without refresh</option>
          <option value="true">Offers refresh</option>
          <option value="false">No refresh</option>
        </FilterSelect>
      </Filters>

      <DataView state={hotels} isEmpty={(rows) => rows.length === 0} empty="No hotels match.">
        {(rows) => (
          <Table head={["Hotel", "City", "Stars", "Refresh", ...(isAdmin ? ["Margin"] : []), "Status"]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell className="font-medium">
                  <Link href={`/hotels/${row.id}`} className="text-lagoon underline-offset-4 hover:underline">
                    {row.name}
                  </Link>
                </Cell>
                <Cell>{row.city}</Cell>
                <Cell>{row.stars ?? "Not rated"}</Cell>
                <Cell>{row.offersRefresh ? "Yes" : "No"}</Cell>
                {isAdmin && <Cell>{formatRupees(row.margin ?? 0)}</Cell>}
                <Cell>
                  <ActiveBadge isActive={row.isActive} />
                </Cell>
              </tr>
            ))}
          </Table>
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
