"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { DataView, PageHeader } from "@/components/list";
import { useUser } from "@/components/user-context";
import { formatRupees } from "@/lib/format";
import type { City, Hotel } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { HotelDialog } from "../hotel-dialog";
import { HotelRates } from "./rates";

export default function HotelPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useUser();
  const hotel = useApi<Hotel>(`/hotels/${id}`);
  const cities = useApi<City[]>(isAdmin ? "/cities" : null);
  const [isEditing, setIsEditing] = useState(false);

  return (
    <>
      <Link href="/hotels" className="mb-3 inline-block text-sm text-lagoon hover:underline">
        Back to hotels
      </Link>
      <DataView state={hotel}>
        {(data) => (
          <>
            <PageHeader title={data.name} description={data.city}>
              {isAdmin && (
                <Button disabled={!cities.data} onClick={() => setIsEditing(true)}>
                  Edit hotel
                </Button>
              )}
            </PageHeader>
            <DetailList
              items={[
                ["Address", data.address],
                ["Phone", data.phone],
                ["Stars", data.stars],
                ["Refresh", data.offersRefresh ? "Yes" : "No"],
                ["Status", data.isActive ? "Active" : "Off"],
                ...(isAdmin ? [["Margin", `${formatRupees(data.margin ?? 0)} per room, per night`] as const] : []),
                [
                  "Map",
                  data.mapsUrl && (
                    <a href={data.mapsUrl} target="_blank" rel="noreferrer" className="text-lagoon hover:underline">
                      Open in Google Maps
                    </a>
                  ),
                ],
              ]}
            />
            {isAdmin && <HotelRates hotelId={id} />}
            {isEditing && (
              <HotelDialog
                hotel={data}
                cities={cities.data ?? []}
                onClose={() => setIsEditing(false)}
                onSaved={() => {
                  setIsEditing(false);
                  hotel.reload();
                }}
              />
            )}
          </>
        )}
      </DataView>
    </>
  );
}
