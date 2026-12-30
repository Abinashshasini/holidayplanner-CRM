"use client";

import { FileText, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { quoteNumber } from "@/lib/format";
import type { Customer, Page, QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useMenu } from "@/lib/use-menu";
import { Avatar } from "./avatar";
import { IconTile } from "./icon-tile";
import { QuoteBadge } from "./quote-parts";

const row = "flex items-center gap-3 rounded-box px-3 py-2.5 text-sm hover:bg-band focus-visible:bg-band";

function Results({ search, onOpen }: { search: string; onOpen: () => void }) {
  const query = new URLSearchParams({ search, limit: "4" });
  const customers = useApi<Page<Customer>>(`/customers?${query}`);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?${query}`);
  const isLoading = customers.loading || quotes.loading;
  const people = customers.data?.items ?? [];
  const found = quotes.data?.items ?? [];

  return (
    <div
      className={`absolute top-full right-0 left-0 z-10 mt-1 rounded-box bg-white p-2 text-ink shadow-menu ${isLoading ? "opacity-70" : ""}`}
    >
      {people.map((customer) => (
        <Link key={customer.id} href={`/customers/${customer.id}`} onClick={onOpen} className={row}>
          <Avatar name={customer.name} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{customer.name}</span>
            <span className="block text-xs text-muted">{customer.phone}</span>
          </span>
        </Link>
      ))}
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
      {people.length + found.length === 0 && (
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
        aria-label="Search customers and quotes"
        title="Ctrl K"
        placeholder="Search customer or quote"
        maxLength={100}
        value={text}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setIsOpen(event.target.value !== ""); // the Escape key empties the box, and that must not open it again
        }}
        className="h-11 w-full rounded-box border border-field/60 bg-white pr-4 pl-11 text-sm placeholder:text-muted hover:border-ink"
      />
      {isOpen && search !== "" && <Results search={search} onOpen={close} />}
    </div>
  );
}
