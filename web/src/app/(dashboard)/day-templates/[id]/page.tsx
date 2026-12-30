"use client";

import { ArrowLeft, CircleAlert, CircleCheck, LoaderCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { DataView } from "@/components/list";
import { Sheet } from "@/components/sheet";
import { useToast } from "@/components/toast";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import type { City, DayTemplate, Place } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AddPlace } from "./add-place";
import { PlaceList } from "./place-list";
import { toBody, useDay, type DayPlace, type SaveState } from "./use-day";

function SaveNote({ state, error, onRetry }: { state: SaveState; error?: string; onRetry: () => void }) {
  if (state === "empty") return <span className="text-muted">It saves by itself while you type</span>;
  if (state === "no-name") {
    return (
      <span className="flex items-center gap-2 font-medium text-danger">
        <CircleAlert aria-hidden className="size-4.5" /> Not saved. Give this day a name.
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span className="flex flex-wrap items-center gap-2 font-medium text-danger">
        <CircleAlert aria-hidden className="size-4.5" /> Not saved. {error}
        <Button onClick={onRetry}>Try again</Button>
      </span>
    );
  }
  const isSaving = state === "saving";
  const Icon = isSaving ? LoaderCircle : CircleCheck;
  return (
    <span className="flex items-center gap-2 text-muted">
      <Icon aria-hidden className={`size-4.5 ${isSaving ? "animate-spin" : "text-leaf"}`} /> {isSaving ? "Saving" : "Saved"}
    </span>
  );
}

// Looks like plain text on paper, and you can type in it
const paper =
  "field-sizing-content -mx-3 block w-[calc(100%+1.5rem)] resize-none rounded-box px-3 py-2 placeholder:text-muted/80 not-read-only:hover:bg-band focus:bg-band focus:outline-none";

function DayPage({ saved }: { saved?: DayTemplate }) {
  const { isAdmin } = useUser();
  const router = useRouter();
  const toast = useToast();
  const places = useApi<Place[]>("/places");
  const cities = useApi<City[]>("/cities");
  const { day, id, state, error, change, saveNow, stop } = useDay(saved);

  function addPlace(place: DayPlace) {
    const { id: placeId, name, city } = place;
    // Without a name the day cannot be saved, so give it a simple one. It is easy to change.
    const title = day.title.trim() ? day.title : `${city} sightseeing`;
    change({ title, places: [...day.places, { id: placeId, name, city }] });
  }

  async function remove() {
    await stop();
    try {
      await api(`/day-templates/${id}`, { method: "DELETE" });
    } catch (err) {
      return toast(err instanceof Error ? err.message : "Something went wrong");
    }
    router.push("/day-templates");
    toast(`“${day.title}” is deleted`, async () => {
      const again = await api<DayTemplate>("/day-templates", { method: "POST", body: toBody(day) });
      router.push(`/day-templates/${again.id}`);
    });
  }

  return (
    <Sheet>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href="/day-templates" className="inline-flex items-center gap-2 hover:underline">
          <ArrowLeft aria-hidden className="size-4" /> All ready-made days
        </Link>
        {isAdmin && (
          <span aria-live="polite">
            <SaveNote state={state} error={error} onRetry={saveNow} />
          </span>
        )}
      </div>

      <h1>
        <textarea
          aria-label="Name of the day"
          placeholder="Name this day"
          rows={1}
          maxLength={200}
          autoFocus={!saved}
          readOnly={!isAdmin}
          value={day.title}
          onChange={(event) => change({ title: event.target.value.replace(/\n/g, " ") })}
          onBlur={saveNow}
          className={`${paper} text-3xl leading-tight font-semibold`}
        />
      </h1>
      <textarea
        aria-label="What happens on this day"
        placeholder="What happens on this day? The customer reads this in the quote."
        rows={3}
        maxLength={2000}
        readOnly={!isAdmin}
        value={day.description}
        onChange={(event) => change({ description: event.target.value })}
        onBlur={saveNow}
        className={`${paper} mt-2 min-h-24 leading-relaxed`}
      />

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Places to visit</h2>
        <p className="mb-3 text-sm text-muted">In the order they see them. A rest day needs no places.</p>
        <PlaceList places={day.places} onChange={isAdmin ? (next) => change({ places: next }) : undefined} />
        {isAdmin && places.data && cities.data && (
          <AddPlace
            chosen={day.places}
            places={places.data}
            cities={cities.data}
            onAdd={addPlace}
            onCreated={() => {
              places.reload();
              cities.reload();
            }}
          />
        )}
        {isAdmin && (places.error ?? cities.error) && <p className="text-danger">{places.error ?? cities.error}</p>}
      </section>

      {isAdmin && id && (
        <div className="mt-12 flex flex-wrap justify-between gap-3 border-t border-line pt-5">
          <Button variant="quiet" className="text-danger! hover:bg-danger-soft!" onClick={remove}>
            <Trash2 aria-hidden className="size-4" /> Delete this day
          </Button>
          <Button
            variant="primary"
            onClick={async () => {
              await saveNow();
              router.push("/day-templates");
            }}
          >
            Done
          </Button>
        </div>
      )}
    </Sheet>
  );
}

export default function DayTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const saved = useApi<DayTemplate>(id === "new" ? null : `/day-templates/${id}`);
  if (id === "new") return <DayPage />;
  return <DataView state={saved}>{(data) => <DayPage key={data.id} saved={data} />}</DataView>;
}
