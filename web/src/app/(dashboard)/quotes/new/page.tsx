"use client";

import { ArrowRight } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ButtonLink } from "@/components/button";
import { Cell, DataView, Filters, NoMatch, PageHeader, PersonCell, Row, SearchField, Table } from "@/components/list";
import { StatusBadge } from "@/components/enquiry-parts";
import { QuoteBuilder } from "@/components/quote-builder/quote-builder";
import { useBuilderData } from "@/components/quote-builder/use-builder-data";
import { formatPhone, tripSummary } from "@/lib/format";
import { draftFromEnquiry } from "@/lib/quote-draft";
import type { Enquiry, Page } from "@/lib/types";
import { useApi } from "@/lib/use-api";

// A quote always belongs to an enquiry, so choose that first
function ChooseEnquiry() {
  const [search, setSearch] = useState("");
  const enquiries = useApi<Page<Enquiry>>(`/enquiries?${new URLSearchParams({ limit: "100", ...(search && { search }) })}`);
  const isOpen = (enquiry: Enquiry) => enquiry.status !== "won" && enquiry.status !== "lost";
  return (
    <>
      <PageHeader title="Who is the quote for?" description="Choose the enquiry. The newest is on top.">
        <ButtonLink href="/enquiries">New customer? Add the enquiry first</ButtonLink>
      </PageHeader>
      <Filters>
        <SearchField label="Search enquiries" placeholder="Name or phone number" value={search} onSearch={setSearch} />
      </Filters>
      <DataView
        state={enquiries}
        isEmpty={(data) => !data.items.some(isOpen)}
        empty={
          search ? <NoMatch what="open enquiry" onClear={() => setSearch("")} /> : "No open enquiries. Add one on the Enquiries page first."
        }
      >
        {(data) => (
          <Table head={["Customer", "Trip", "Status", ""]}>
            {data.items.filter(isOpen).map((enquiry) => {
              const href = `/quotes/new?enquiry=${enquiry.id}`;
              return (
                <Row key={enquiry.id} href={href}>
                  <PersonCell name={enquiry.customerName} href={href}>
                    {formatPhone(enquiry.customerPhone)}
                  </PersonCell>
                  <Cell>
                    <span className="font-medium">{enquiry.destination ?? "Trip not decided"}</span>
                    <span className="block text-[0.8125rem] text-muted">{tripSummary(enquiry)}</span>
                  </Cell>
                  <Cell onPhone="corner">
                    <StatusBadge status={enquiry.status} />
                  </Cell>
                  <Cell onPhone="hide" className="text-right @4xl/table:py-2!">
                    <ButtonLink href={href} variant="quiet" className="min-h-10! px-4!">
                      Make quote <span className="sr-only">for {enquiry.customerName}</span> <ArrowRight aria-hidden className="size-4" />
                    </ButtonLink>
                  </Cell>
                </Row>
              );
            })}
          </Table>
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

export default function NewQuotePage() {
  const enquiryId = useSearchParams().get("enquiry");
  return enquiryId ? <NewQuote key={enquiryId} enquiryId={enquiryId} /> : <ChooseEnquiry />;
}
