"use client";

import { Hotel as HotelIcon, Pencil } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { ActiveBadge, DataView, PageHeader, Stars } from "@/components/list";
import { Panel } from "@/components/panel";
import { useUser } from "@/components/user-context";
import { formatPhone, formatRupees } from "@/lib/format";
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
      <BackLink href="/hotels">All hotels</BackLink>
      <DataView state={hotel}>
        {(data) => (
          <>
            <PageHeader title={data.name} description={data.city}>
              {isAdmin && (
                <Button disabled={!cities.data} onClick={() => setIsEditing(true)}>
                  <Pencil aria-hidden className="size-4" /> Change details
                </Button>
              )}
            </PageHeader>
            <Panel title="Details" icon={HotelIcon} flush>
              <DetailList
                items={[
                  ["Address", data.address],
                  [
                    "Phone",
                    data.phone && (
                      <a href={`tel:${data.phone}`} className="underline-offset-4 hover:underline">
                        {formatPhone(data.phone)}
                      </a>
                    ),
                  ],
                  ["Stars", <Stars key="stars" count={data.stars} />],
                  ["Refreshment room", data.offersRefresh ? "Yes" : "No"],
                  ["Status", <ActiveBadge key="status" isActive={data.isActive} />],
                  ...(isAdmin ? [["Our margin", `${formatRupees(data.margin ?? 0)} per room, per night`] as const] : []),
                  [
                    "Map",
                    data.mapsUrl && (
                      <a
                        href={data.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
                      >
                        Open in Google Maps
                      </a>
                    ),
                  ],
                ]}
              />
            </Panel>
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
