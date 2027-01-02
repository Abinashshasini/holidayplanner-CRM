"use client";

import { CircleCheck, Clock, Hotel, Pencil, Phone, Ticket } from "lucide-react";
import { Button } from "@/components/button";
import { Panel } from "@/components/panel";
import { Tag } from "@/components/tag";
import { formatDate, formatPhone, formatWhen, roomText } from "@/lib/format";
import { type Booking, type BookingStay } from "@/lib/types";

type Props = {
  booking: Booking;
  isOpen: boolean; // false when the booking is cancelled
  onChange: (stay: BookingStay, isAnswer: boolean) => void;
  onVoucher: (stay: BookingStay) => void;
};

function StayRow({ stay, isOpen, onChange, onVoucher }: Omit<Props, "booking"> & { stay: BookingStay }) {
  const isDayUse = stay.checkIn === stay.checkOut;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2.5">
          <span className="text-lg font-medium">{stay.hotel}</span>
          {stay.confirmedAt ? (
            <Tag color="leaf" icon={CircleCheck}>
              Hotel said yes
            </Tag>
          ) : (
            <Tag color="sand" icon={Clock}>
              Not asked yet
            </Tag>
          )}
        </p>
        <p className="mt-1">
          {stay.city},{" "}
          {isDayUse ? `${formatDate(stay.checkIn)}, a few hours on arrival` : `${formatDate(stay.checkIn)} to ${formatDate(stay.checkOut)}`}
        </p>
        <ul className="text-sm text-muted">
          {stay.roomLines.map((line, i) => (
            <li key={i}>{roomText(line)}</li>
          ))}
        </ul>
        {stay.phone && (
          <a href={`tel:${stay.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium hover:underline">
            <Phone aria-hidden className="size-3.5" /> {formatPhone(stay.phone)}
          </a>
        )}
        {stay.voucherSentAt && <p className="mt-1 text-sm text-leaf-ink">Voucher sent {formatWhen(stay.voucherSentAt).toLowerCase()}</p>}
      </div>
      {isOpen && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onChange(stay, false)}>
            <Pencil aria-hidden className="size-4" /> Change <span className="sr-only">{stay.hotel}</span>
          </Button>
          {stay.confirmedAt ? (
            <Button onClick={() => onVoucher(stay)}>
              <Ticket aria-hidden className="size-4" /> Open voucher <span className="sr-only">for {stay.hotel}</span>
            </Button>
          ) : (
            <Button onClick={() => onChange(stay, true)}>
              <CircleCheck aria-hidden className="size-4" /> The hotel said yes <span className="sr-only">: {stay.hotel}</span>
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export const HotelsPanel = ({ booking, ...props }: Props) => (
  <Panel title="Hotels" icon={Hotel} hint="Ask each hotel. When it says yes, its voucher is ready." flush>
    <ul className="divide-y divide-line">
      {booking.stays.map((stay) => (
        <StayRow key={stay.id} stay={stay} {...props} />
      ))}
    </ul>
  </Panel>
);
