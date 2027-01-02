"use client";

import { createElement } from "react";
import { quoteNumber } from "./format";
import type { Quote } from "./types";
import { usePdf } from "./use-pdf";

const load = async (quote: Quote) => createElement((await import("@/components/quote-pdf/quote-pdf")).QuotePdf, { quote });

// "HP-0002 v2 Balraj Sharma.pdf"
export const useQuotePdf = (quote: Quote) => usePdf(quote, `${quoteNumber(quote)} ${quote.customerName}`, load);
