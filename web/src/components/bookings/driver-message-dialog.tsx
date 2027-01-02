"use client";

import { Copy, MessageCircle, TriangleAlert } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api";
import { driverLink, driverMessage } from "@/lib/driver";
import type { Booking, BookingDriver } from "@/lib/types";

type Props = { booking: Booking; driver: BookingDriver; onSent: () => void; onClose: () => void };

// The message is ready. Somebody reads it, can add a line, and sends it.
export function DriverMessageDialog({ booking, driver, onSent, onClose }: Props) {
  const [text, setText] = useState(() => driverMessage(booking, driver));
  const [error, setError] = useState<string>();
  const box = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();

  const unsure = [...new Set(booking.stays.filter((stay) => !stay.confirmedAt).map((stay) => stay.hotel))];
  const unknown = [
    !booking.arrival && "the pickup place",
    !booking.arrivalTime && "the pickup time",
    !booking.departure && "the drop place",
  ].filter(Boolean);

  async function markSent() {
    setError(undefined);
    try {
      await api(`/bookings/${booking.id}/sent`, { method: "POST", body: { paper: "driver", driverId: driver.id } });
      onSent();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied. Paste it in WhatsApp.");
    } catch {
      // The browser does not allow it, so the text is marked and Ctrl + C works
      box.current?.select();
      toast("The text is marked. Press Ctrl + C to copy it.");
    }
  }

  return (
    <Dialog title={`Trip plan for ${driver.name}`} isWide onClose={onClose}>
      <div className="flex flex-col gap-5 lg:flex-row">
        <textarea
          ref={box}
          aria-label="Message to the driver"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-[50dvh] min-w-0 shrink-0 resize-none rounded-box border border-field bg-leaf-soft/50 p-5 leading-relaxed focus:border-ink focus:outline-none lg:h-[calc(100dvh-9.5rem)] lg:flex-1 lg:shrink"
        />
        <div className="flex flex-col gap-2.5 lg:w-72">
          <h3 className="text-lg font-semibold">Read it, then send it</h3>
          <p className="mb-2 text-muted">
            Look at the pickup, the times and the hotels. You can change the text here. The stars make words bold in WhatsApp. There is no
            price in it.
          </p>
          {unknown.length > 0 && (
            <p className="flex gap-2 rounded-box bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>We do not know {unknown.join(", ")}. Write it in the text.</span>
            </p>
          )}
          {unsure.length > 0 && (
            <p className="flex gap-2 rounded-box bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{unsure.join(", ")}: not confirmed yet. The hotel can still change.</span>
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-box bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <Button
            variant="primary"
            onClick={() => {
              window.open(driverLink(driver, text), "_blank", "noopener");
              markSent();
            }}
          >
            <MessageCircle aria-hidden className="size-4" /> Send on WhatsApp
          </Button>
          <Button onClick={copy}>
            <Copy aria-hidden className="size-4" /> Copy the message
          </Button>
          <Button onClick={markSent}>I already sent it</Button>
        </div>
      </div>
    </Dialog>
  );
}
