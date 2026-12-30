"use client";

import { useEffect, useState } from "react";
import { quoteNumber } from "./format";
import type { Quote } from "./types";

export type QuoteFile = { file: File; url: string };

// "HP-0002 v2 Balraj Sharma.pdf", without characters a phone or Windows refuses in a file name
const fileName = (quote: Quote) =>
  `${quoteNumber(quote)} ${quote.customerName}`.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim() + ".pdf";

// Makes the PDF in the browser. The library is big, so it is loaded only on this page.
export function useQuotePdf(quote: Quote) {
  const [result, setResult] = useState<QuoteFile>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | undefined;
    let isCurrent = true;

    async function make() {
      const [{ createElement }, { pdf }, { QuotePdf }] = await Promise.all([
        import("react"),
        import("@react-pdf/renderer"),
        import("@/components/quote-pdf/quote-pdf"),
      ]);
      const element = createElement(QuotePdf, { quote }) as unknown as Parameters<typeof pdf>[0];
      const blob = await pdf(element).toBlob();
      if (!isCurrent) return;
      const file = new File([blob], fileName(quote), { type: "application/pdf" });
      url = URL.createObjectURL(file);
      setResult({ file, url });
    }

    make().catch((err) => {
      console.error(err);
      if (isCurrent) setFailed(true);
    });
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url); // gives the memory back
    };
  }, [quote]);

  return { pdf: result, failed };
}
