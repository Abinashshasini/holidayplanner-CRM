"use client";

import { useEffect, useState } from "react";
import type { QuoteDraft } from "@/lib/quote-draft";

const VERSION = 1; // raise this when QuoteDraft changes shape, so an old draft is not read

type Kept = { version: number; start: string; draft: QuoteDraft };

function read(key: string, start: string, mustMatch: boolean): QuoteDraft | undefined {
  try {
    const kept: Kept | null = JSON.parse(localStorage.getItem(key) ?? "null");
    if (kept?.version !== VERSION) return undefined;
    // Someone else changed the saved quote after this draft was kept, so the draft is too old
    if (mustMatch && kept.start !== start) return undefined;
    return kept.draft;
  } catch {
    return undefined; // the browser does not allow storage
  }
}

function forget(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing was kept
  }
}

// Keeps a half-finished quote in this browser. A phone call or another page never costs the work.
export function useKeptDraft(initial: QuoteDraft, quoteId?: string) {
  const key = quoteId ? `quote:${quoteId}` : `quote:new:${initial.enquiryId}`;
  const [start] = useState(initial);
  const [kept] = useState(() => read(key, JSON.stringify(initial), quoteId !== undefined));
  const [draft, setDraft] = useState(kept ?? start);
  const [wasKept, setWasKept] = useState(kept !== undefined);

  useEffect(() => {
    if (draft === start) return;
    try {
      const value: Kept = { version: VERSION, start: JSON.stringify(start), draft };
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // no storage: the page still works
    }
  }, [key, start, draft]);

  function startAgain() {
    forget(key);
    setDraft(start);
    setWasKept(false);
  }

  return { draft, setDraft, wasKept, startAgain, forget: () => forget(key) };
}
