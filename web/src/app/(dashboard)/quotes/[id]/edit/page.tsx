"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { DataView, PageHeader } from "@/components/list";
import { QuoteBuilder } from "@/components/quote-builder/quote-builder";
import { useBuilderData } from "@/components/quote-builder/use-builder-data";
import { draftFromQuote } from "@/lib/quote-draft";
import type { Quote } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function EditQuotePage() {
  const { id } = useParams<{ id: string }>();
  const quote = useApi<Quote>(`/quotes/${id}`);
  const data = useBuilderData();

  return (
    <DataView state={quote}>
      {(row) =>
        row.status !== "draft" ? (
          <>
            <PageHeader
              title="This quote was already sent"
              description="The customer has this version, so it stays as it is. Make a new version to change it."
            />
            <Link href={`/quotes/${id}`} className="font-medium underline underline-offset-4">
              Back to the quote
            </Link>
          </>
        ) : (
          <DataView state={data}>
            {(lists) => (
              <QuoteBuilder
                initial={draftFromQuote(row)}
                data={lists}
                customerName={row.customerName}
                customerPhone={row.customerPhone}
                quoteId={id}
              />
            )}
          </DataView>
        )
      }
    </DataView>
  );
}
