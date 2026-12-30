"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { OptionPreview } from "@/lib/types";

export type Preview = { data?: OptionPreview[]; error?: string; loading: boolean };

// Asks the API for the prices. The browser never works out a price itself.
// Without a body there is nothing to ask yet.
export function usePreview(body?: string): Preview {
  const [result, setResult] = useState<{ body: string; data?: OptionPreview[]; error?: string }>();

  useEffect(() => {
    if (body === undefined) return;
    let isCurrent = true;
    // Wait until typing stops, so there is one request and not one per digit
    const timer = setTimeout(() => {
      api<OptionPreview[]>("/quotes/preview", { method: "POST", body: JSON.parse(body) }).then(
        (data) => isCurrent && setResult({ body, data }),
        (err: Error) => isCurrent && setResult({ body, error: err.message }),
      );
    }, 300);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [body]);

  if (body === undefined) return { loading: false };
  return { data: result?.data, error: result?.error, loading: result?.body !== body };
}
