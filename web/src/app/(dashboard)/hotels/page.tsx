"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { ActionsCell, ActiveBadge, Cell, DataView, Filters, FilterSelect, PageHeader, Stars, Table, YesNo } from "@/components/list";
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
            <Plus aria-hidden className="size-4" /> Add hotel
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
          <option value="">In use and not in use</option>
          <option value="true">In use</option>
          <option value="false">Not in use</option>
        </FilterSelect>
        <FilterSelect
          aria-label="Refreshment room"
          value={filters.offersRefresh}
          onChange={(e) => setFilters({ ...filters, offersRefresh: e.target.value })}
        >
          <option value="">All hotels</option>
          <option value="true">Has refreshment rooms</option>
          <option value="false">No refreshment rooms</option>
        </FilterSelect>
      </Filters>

      <DataView state={hotels} isEmpty={(rows) => rows.length === 0} empty="No hotels match.">
        {(rows) => (
          <Table head={["Hotel", "City", "Stars", "Refreshment room", ...(isAdmin ? ["Our margin"] : []), "Status", ""]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell>
                  <Link href={`/hotels/${row.id}`} className="font-medium underline-offset-4 hover:underline">
                    {row.name}
                  </Link>
                </Cell>
                <Cell>{row.city}</Cell>
                <Cell>
                  <Stars count={row.stars} />
                </Cell>
                <Cell>
                  <YesNo value={row.offersRefresh} />
                </Cell>
                {isAdmin && <Cell className="font-medium">{formatRupees(row.margin ?? 0)}</Cell>}
                <Cell>
                  <ActiveBadge isActive={row.isActive} />
                </Cell>
                <ActionsCell>
                  <ButtonLink href={`/hotels/${row.id}`} className="min-h-10! px-4!">
                    Open <ChevronRight aria-hidden className="size-4" />
                  </ButtonLink>
                </ActionsCell>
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
