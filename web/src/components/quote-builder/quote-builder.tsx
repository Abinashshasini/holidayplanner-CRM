"use client";

import { ArrowDown, History } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { formatPhone, formatRupees } from "@/lib/format";
import { fitFrames, isEmptyDay } from "@/lib/day-plan";
import { findTodos, suggestTitle, toQuoteInput, type QuoteDraft, type Todo } from "@/lib/quote-draft";
import { missingBeds } from "@/lib/rooms";
import type { City, DayTemplate, Hotel, Place, Quote, TripPackage, Vehicle } from "@/lib/types";
import { CarSection } from "./car-section";
import { DaysSection } from "./days-section";
import { HotelsSection } from "./hotels-section";
import { PackagePicker } from "./package-picker";
import { PriceSection } from "./price-section";
import { TripSection } from "./trip-section";
import { useKeptDraft } from "./use-kept-draft";
import { usePreview } from "./use-preview";

export type QuoteDefaults = { validUntil: string; gstPercent: number };

export type BuilderData = {
  cities: City[];
  places: Place[];
  templates: DayTemplate[];
  hotels: Hotel[];
  vehicles: Vehicle[];
  packages: TripPackage[];
  defaults: QuoteDefaults;
};

// Changes the draft. With a message, the screen says what happened and offers Undo.
type Update = (change: (draft: QuoteDraft) => QuoteDraft, message?: string) => void;

export type SectionProps = { draft: QuoteDraft; update: Update; data: BuilderData };

// Shows the part of the page that still needs something, and puts the cursor there
function goTo({ id }: Todo) {
  const part = document.getElementById(id);
  if (part instanceof HTMLDetailsElement) part.open = true;
  part?.scrollIntoView({ behavior: "smooth", block: "start" });
  const fields = [...(part?.querySelectorAll<HTMLElement>("input, select, button") ?? [])];
  const isMissing = (field: HTMLElement) => field instanceof HTMLSelectElement && field.value === "" && !field.disabled;
  (fields.find(isMissing) ?? fields[0])?.focus({ preventScroll: true });
}

type Props = {
  initial: QuoteDraft;
  data: BuilderData;
  customerName: string;
  customerPhone: string;
  quoteId?: string; // left out when this is a new quote
};

export function QuoteBuilder({ initial, data, customerName, customerPhone, quoteId }: Props) {
  const router = useRouter();
  const toast = useToast();
  const { isAdmin } = useUser();
  const { draft, setDraft, wasKept, startAgain, forget } = useKeptDraft(initial, quoteId);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const update: Update = (change, message) => {
    setError(undefined);
    setDraft((old) => {
      // Another city or hotel also changes the steps that follow from it, such as "Check in at your hotel in Puri"
      const next = fitFrames(old, change(old), data.cities);
      // The name follows the cities, until someone writes their own name
      const isOwnName = old.title !== "" && old.title !== suggestTitle(old, data.cities);
      const isTypingName = next.title !== old.title;
      return isOwnName || isTypingName ? next : { ...next, title: suggestTitle(next, data.cities) };
    });
    if (!message) return;
    // Undo brings back the plan, and leaves alone what was typed elsewhere in the meantime
    const { stops, days, vehicle, options, refresh, hotelFirst, arrival, departure } = draft;
    toast(message, () => setDraft((old) => ({ ...old, stops, days, vehicle, options, refresh, hotelFirst, arrival, departure })));
  };

  const todos = findTodos(draft);
  // The API needs all of it for a price, except the names
  const waitsFor = todos.find((todo) => todo.id !== "title" && !todo.id.startsWith("day-") && todo.id !== "more");
  const forPrice = {
    ...draft,
    title: "Preview",
    message: "",
    validUntil: draft.startDate,
    days: draft.days.map(() => ({ title: "Day", description: "", steps: [] })),
  };
  const preview = usePreview(waitsFor || (draft.refresh && !draft.refresh.cityId) ? undefined : JSON.stringify(toQuoteInput(forPrice)));

  const prices = draft.options.map((option, i) => {
    const item = preview.data?.[i];
    return item && item.error === undefined ? { name: option.name, option, item } : undefined;
  });
  const isBadlyRounded = prices.some((price) => {
    const calculated = price?.item.option.price.calculated ?? 0;
    const roundTo = price?.option.roundTo ?? null;
    return roundTo !== null && (roundTo < calculated || roundTo > calculated * 2);
  });
  if (preview.data?.some((item) => item.error !== undefined)) todos.push({ id: "price", text: "Look at the price" });
  else if (isBadlyRounded) todos.push({ id: "price", text: "Look at the rounded price" });
  else if (!isAdmin && prices.some((price) => price && price.option.discount > price.item.maxDiscount)) {
    todos.push({ id: "price", text: "Give a smaller discount" });
  }
  const next = todos[0];
  // Only a warning: a family may really want to share
  const noBed = Math.max(0, ...draft.options.flatMap((option) => option.stays.map((lines) => missingBeds(lines, draft))));

  // "Change the price" on the quote opens this page at the price
  useEffect(() => {
    if (window.location.hash === "#price") document.getElementById("price")?.scrollIntoView();
  }, []);

  async function save() {
    setSaving(true);
    setError(undefined);
    try {
      const body = toQuoteInput(draft);
      const quote = quoteId
        ? await api<Quote>(`/quotes/${quoteId}`, { method: "PUT", body })
        : await api<Quote>("/quotes", { method: "POST", body });
      forget();
      router.push(`/quotes/${quote.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSaving(false);
    }
  }

  const section = { draft, update, data };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {wasKept && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-box bg-primary-soft px-5 py-3">
          <History aria-hidden className="size-4.5 text-primary" />
          <span className="flex-1">We kept what you filled in before. You can go on.</span>
          <Button variant="quiet" className="min-h-10! hover:bg-white!" onClick={startAgain}>
            Start again
          </Button>
        </p>
      )}
      <TripSection {...section} customer={`${customerName}, ${formatPhone(customerPhone)}`} />
      {data.packages.length > 0 && draft.days.every(isEmptyDay) && <PackagePicker {...section} />}
      <DaysSection {...section} />
      <HotelsSection {...section} />
      <CarSection {...section} />
      <PriceSection {...section} preview={preview} waitsFor={waitsFor?.text} />

      {/* Always in view: the price so far, and the one thing to do next */}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-box bg-white px-5 py-3 shadow-menu">
        <div className="min-w-0">
          {error ? (
            <p role="alert" className="font-medium text-danger">
              {error}
            </p>
          ) : (
            <>
              <p className={`flex flex-wrap gap-x-5 ${preview.loading ? "opacity-60" : ""}`}>
                {!waitsFor &&
                  prices.map(
                    (price, i) =>
                      price && (
                        <span key={i}>
                          <span className="text-lg font-semibold">{formatRupees(price.item.option.price.total)}</span>{" "}
                          <span className="text-sm text-muted">{price.name}</span>
                        </span>
                      ),
                  )}
              </p>
              <p className="text-sm text-muted">
                {todos.length === 0 ? "Everything is filled in" : `${todos.length} ${todos.length === 1 ? "thing" : "things"} left`}
                {noBed > 0 && (
                  <span className="font-medium text-danger">. {noBed === 1 ? "1 person has" : `${noBed} people have`} no bed</span>
                )}
              </p>
            </>
          )}
        </div>
        {next ? (
          <Button variant="primary" onClick={() => goTo(next)}>
            {next.text} <ArrowDown aria-hidden className="size-4" />
          </Button>
        ) : (
          <Button variant="primary" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save quote"}
          </Button>
        )}
      </div>
    </div>
  );
}
