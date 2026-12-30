"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DataView, PageHeader } from "@/components/list";
import { StatusBadge } from "@/components/enquiry-parts";
import { QuoteBuilder } from "@/components/quote-builder/quote-builder";
import { useBuilderData } from "@/components/quote-builder/use-builder-data";
import { tripSummary } from "@/lib/format";
import { draftFromEnquiry } from "@/lib/quote-draft";
import type { Enquiry, Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

// A quote always belongs to an enquiry, so choose that first
function ChooseEnquiry() {
  const enquiries = useApi<Page<Enquiry>>("/enquiries?limit=100");
  const isOpen = (enquiry: Enquiry) => enquiry.status !== "won" && enquiry.status !== "lost";
  return (
    <>
      <PageHeader title="New quote" description="Choose the enquiry this quote is for. The newest is first." />
      <DataView
        state={enquiries}
        isEmpty={(data) => !data.items.some(isOpen)}
        empty="No open enquiries. Add one on the Enquiries page, then come back."
      >
        {(data) => (
          <ul className="grid gap-3 md:grid-cols-2">
            {data.items.filter(isOpen).map((enquiry) => (
              <li key={enquiry.id}>
                <Link
                  href={`/quotes/new?enquiry=${enquiry.id}`}
                  className="flex h-full items-start justify-between gap-4 rounded-box bg-white p-5 shadow-card outline-ink hover:outline-1"
                >
                  <span>
                    <span className="block text-xl">{enquiry.customerName}</span>
                    <span className="block text-sm">{enquiry.destination ?? "Destination not set"}</span>
                    <span className="block text-sm text-muted">{tripSummary(enquiry)}</span>
                  </span>
                  <StatusBadge status={enquiry.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DataView>
    </>
  );
}

function NewQuote({ enquiryId }: { enquiryId: string }) {
  const enquiry = useApi<Enquiry>(`/enquiries/${enquiryId}`);
  const data = useBuilderData();
  return (
    <DataView state={enquiry}>
      {(row) => (
        <DataView state={data}>
          {(lists) => (
            <QuoteBuilder
              initial={draftFromEnquiry(
                row,
                lists.defaults.validUntil,
                lists.cities.filter((city) => lists.hotels.some((hotel) => hotel.cityId === city.id)),
              )}
              data={lists}
              customerName={row.customerName}
              customerPhone={row.customerPhone}
            />
          )}
        </DataView>
      )}
    </DataView>
  );
}

function Content() {
  const enquiryId = useSearchParams().get("enquiry");
  return enquiryId ? <NewQuote key={enquiryId} enquiryId={enquiryId} /> : <ChooseEnquiry />;
}

// Next.js needs <Suspense> around anything that reads the ?query part of the URL
export default function NewQuotePage() {
  return (
    <Suspense>
      <Content />
    </Suspense>
  );
}
