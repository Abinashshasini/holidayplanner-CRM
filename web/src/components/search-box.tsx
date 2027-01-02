"use client";

import { FileText, Search, TicketCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bookingNumber, bookingStep } from "@/lib/booking";
import { formatDate, formatPhone, quoteNumber } from "@/lib/format";
import type { BookingRow, Customer, Page, QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useMenu } from "@/lib/use-menu";
import { Avatar } from "./avatar";
import { BookingTag } from "./bookings/booking-tag";
import { IconTile } from "./icon-tile";
import { isReplaced, QuoteBadge } from "./quote-parts";

const row = "flex items-center gap-3 rounded-box px-3 py-2.5 text-sm hover:bg-band focus-visible:bg-band";

type GroupProps = { title: string; children: React.ReactNode };

const Group = ({ title, children }: GroupProps) => (
  <section className="not-first:mt-1 not-first:border-t not-first:border-line not-first:pt-1">
    <h2 className="px-3 pt-2 pb-1 text-xs tracking-normal text-muted">{title}</h2>
    {children}
  </section>
);

function Results({ search, onOpen }: { search: string; onOpen: () => void }) {
  const query = new URLSearchParams({ search, limit: "4" });
  const customers = useApi<Page<Customer>>(`/customers?${query}`);
  const upcoming = useApi<Page<BookingRow>>(`/bookings?${query}&show=upcoming`);
  const past = useApi<Page<BookingRow>>(`/bookings?${query}&show=past`);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?${query}`);
  const isLoading = customers.loading || quotes.loading || upcoming.loading || past.loading;
  const people = customers.data?.items ?? [];
  const bookings = [...(upcoming.data?.items ?? []), ...(past.data?.items ?? [])].slice(0, 4);
  // A booked trip shows once, as a booking. An older version of a quote is not what people look for.
  const rows = quotes.data?.items ?? [];
  const found = rows.filter((quote) => !isReplaced(quote, rows) && !bookings.some((booking) => booking.id === quote.bookingId));
  const total = people.length + bookings.length + found.length;

  return (
    <div
      className={`absolute top-full right-0 left-0 z-10 mt-1 max-h-[70dvh] overflow-y-auto rounded-box bg-white p-2 text-ink shadow-menu ${isLoading ? "opacity-70" : ""}`}
    >
      {people.length > 0 && (
        <Group title="Customers">
          {people.map((customer) => (
            <Link key={customer.id} href={`/customers/${customer.id}`} onClick={onOpen} className={row}>
              <Avatar name={customer.name} />
              <span className="min-w-0">
                <span className="block truncate font-medium">{customer.name}</span>
                <span className="block text-xs text-muted">{formatPhone(customer.phone)}</span>
              </span>
            </Link>
          ))}
        </Group>
      )}
      {bookings.length > 0 && (
        <Group title="Bookings">
          {bookings.map((booking) => (
            <Link key={booking.id} href={`/bookings/${booking.id}`} onClick={onOpen} className={row}>
              <IconTile icon={TicketCheck} className="size-9 rounded-full" iconClass="size-4" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{booking.guestName}</span>
                <span className="block truncate text-xs text-muted">
                  {bookingNumber(booking)}, starts {formatDate(booking.startDate)}
                </span>
              </span>
              <BookingTag step={bookingStep(booking)} />
            </Link>
          ))}
        </Group>
      )}
      {found.length > 0 && (
        <Group title="Quotes">
          {found.map((quote) => (
            <Link key={quote.id} href={`/quotes/${quote.id}`} onClick={onOpen} className={row}>
              <IconTile icon={FileText} className="size-9 rounded-full" iconClass="size-4" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{quote.title}</span>
                <span className="block truncate text-xs text-muted">
                  {quoteNumber(quote)} for {quote.customerName}
                </span>
              </span>
              <QuoteBadge quote={quote} />
            </Link>
          ))}
        </Group>
      )}
      {total === 0 && (
        <p className="px-3 py-5 text-center text-sm text-muted">{isLoading ? "Searching…" : `Nothing found for “${search}”.`}</p>
      )}
    </div>
  );
}

export function SearchBox({ className = "" }: { className?: string }) {
  const { ref, isOpen, setIsOpen } = useMenu();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");

  // Wait until typing stops, so there is one request and not one per letter
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function close() {
    setIsOpen(false);
    setText("");
    setSearch("");
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <Search aria-hidden className="pointer-events-none absolute top-5.5 left-3.5 size-4.5 -translate-y-1/2 text-muted" />
      <input
        ref={input}
        type="search"
        aria-label="Search customers, bookings and quotes"
        title="Ctrl K"
        placeholder="Search name, phone or booking number"
        maxLength={100}
        value={text}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setIsOpen(event.target.value !== ""); // the Escape key empties the box, and that must not open it again
        }}
        onKeyDown={(event) => {
          // The Enter key opens the first one that was found
          if (event.key === "Enter" && search === text.trim()) ref.current?.querySelector("a")?.click();
        }}
        className="h-11 w-full rounded-box border border-field/60 bg-white pr-4 pl-11 text-sm placeholder:text-muted hover:border-ink"
      />
      {isOpen && search !== "" && <Results search={search} onOpen={close} />}
    </div>
  );
}
