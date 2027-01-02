"use client";

import { Car, CircleCheck, Clock, MessageCircle, Phone, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { DeleteDialog } from "@/components/dialog";
import { DeleteButton, EditButton } from "@/components/list";
import { Panel } from "@/components/panel";
import { Tag } from "@/components/tag";
import { api } from "@/lib/api";
import { formatPhone, formatWhen } from "@/lib/format";
import type { Booking, BookingDriver } from "@/lib/types";

type Props = {
  booking: Booking;
  onAdd: () => void;
  onEdit: (driver: BookingDriver) => void;
  onMessage: (driver: BookingDriver) => void;
  reload: () => void;
};

export function DriversPanel({ booking, onAdd, onEdit, onMessage, reload }: Props) {
  const [removing, setRemoving] = useState<BookingDriver>();
  const { drivers, vehicle } = booking;

  return (
    <Panel
      title={drivers.length > 1 ? "Drivers" : "Driver"}
      icon={Car}
      hint={vehicle ? `${vehicle.count} x ${vehicle.name}` : undefined}
      action={
        <Button onClick={onAdd}>
          <Plus aria-hidden className="size-4" /> {drivers.length === 0 ? "Add the driver" : "Add another driver"}
        </Button>
      }
      flush
    >
      {drivers.length === 0 ? (
        <p className="p-5 text-muted">Add the name and number. The trip plan for WhatsApp is ready then.</p>
      ) : (
        <ul className="divide-y divide-line">
          {drivers.map((driver) => (
            <li key={driver.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2.5">
                  <span className="text-lg font-medium">{driver.name}</span>
                  {driver.sentAt ? (
                    <Tag color="leaf" icon={CircleCheck}>
                      Has the plan
                    </Tag>
                  ) : (
                    <Tag color="sand" icon={Clock}>
                      Not sent yet
                    </Tag>
                  )}
                </p>
                <p className="mt-1">{driver.vehicle}</p>
                <a href={`tel:${driver.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium hover:underline">
                  <Phone aria-hidden className="size-3.5" /> {formatPhone(driver.phone)}
                </a>
                {driver.sentAt && <p className="mt-1 text-sm text-leaf-ink">Sent {formatWhen(driver.sentAt).toLowerCase()}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => onMessage(driver)}>
                  <MessageCircle aria-hidden className="size-4" /> Open trip plan <span className="sr-only">for {driver.name}</span>
                </Button>
                <EditButton name={driver.name} onClick={() => onEdit(driver)} />
                <DeleteButton name={driver.name} onClick={() => setRemoving(driver)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {removing && (
        <DeleteDialog
          title={`Take ${removing.name} off this trip?`}
          message={removing.sentAt ? "He has the trip plan already, so call him too." : "You can add him again later."}
          onConfirm={async () => {
            await api(`/bookings/${booking.id}/drivers/${removing.id}`, { method: "DELETE" });
            setRemoving(undefined);
            reload();
          }}
          onClose={() => setRemoving(undefined)}
        />
      )}
    </Panel>
  );
}
