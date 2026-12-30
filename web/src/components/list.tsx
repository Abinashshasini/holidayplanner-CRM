"use client";

import { Check, ChevronLeft, ChevronRight, CircleAlert, Pencil, Search, Star, Trash2, X } from "lucide-react";
import type { ApiState } from "@/lib/use-api";
import { EmptyArt } from "./art/page-art";
import { Button } from "./button";
import { Tag } from "./tag";

type HeaderProps = { title: string; description?: string; children?: React.ReactNode };

export const PageHeader = ({ title, description, children }: HeaderProps) => (
  <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-box bg-white px-5 py-4 shadow-card">
    <div>
      <h1 className="text-2xl leading-tight text-balance">{title}</h1>
      {description && <p className="mt-0.5 max-w-prose text-sm text-muted">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2 empty:hidden">{children}</div>}
  </header>
);

// Grey shapes where the content will be, so the page does not jump when it arrives
export const Skeleton = ({ className = "h-64" }: { className?: string }) => (
  <div className={`animate-pulse rounded-box bg-white/60 ${className}`} />
);

export const EmptyState = ({ children }: { children: React.ReactNode }) => (
  <div data-sheet className="flex flex-col items-center gap-4 rounded-box bg-white px-6 py-10 text-center text-muted shadow-card">
    <EmptyArt className="w-52" />
    <div className="max-w-sm">{children}</div>
  </div>
);

type DataViewProps<T> = {
  state: ApiState<T>;
  isEmpty?: (data: T) => boolean;
  empty?: React.ReactNode;
  children: (data: T) => React.ReactNode;
};

// Shows one of: loading, an error, "nothing here yet", or the data
export function DataView<T>({ state, isEmpty, empty, children }: DataViewProps<T>) {
  if (state.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-box bg-white p-8 text-center">
        <CircleAlert aria-hidden className="size-8 text-danger" />
        <p className="text-sm text-danger">{state.error}</p>
        <Button onClick={state.reload}>Try again</Button>
      </div>
    );
  }
  if (state.data === undefined) {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-12" />
        <Skeleton />
      </div>
    );
  }
  if (isEmpty?.(state.data)) return <EmptyState>{empty}</EmptyState>;
  return (
    <div aria-busy={state.loading} className={state.loading ? "opacity-60" : ""}>
      {children(state.data)}
    </div>
  );
}

// White paper with thin lines, and nothing else
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div data-sheet className="relative overflow-x-auto rounded-box bg-white shadow-card">
      <table className="w-full border-separate border-spacing-0 text-left text-sm">
        <thead>
          <tr>
            {head.map((label, i) => {
              return (
                <th
                  key={i}
                  scope="col"
                  className="border-b border-line px-4 py-3.5 text-[0.8125rem] font-medium whitespace-nowrap text-muted first:pl-6 last:pr-6"
                >
                  {label || <span className="sr-only">Actions</span>}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="[&>tr:hover>td]:bg-band [&>tr:last-child>td]:border-b-0 [&>tr>td]:border-b [&>tr>td]:border-line">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export const Cell = ({ className = "", ...props }: React.ComponentProps<"td">) => (
  <td className={`px-4 py-3.5 align-middle transition-colors first:pl-6 last:pr-4 ${className}`} {...props} />
);

export const ActionsCell = ({ children }: { children: React.ReactNode }) => (
  <Cell className="py-2!">
    <div className="flex items-center justify-end gap-1.5">{children}</div>
  </Cell>
);

type RowButtonProps = Omit<React.ComponentProps<"button">, "children"> & { name: string };

const rowButton =
  "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-box px-3 text-sm font-medium transition-colors disabled:opacity-50";

// A word next to the icon, so nobody has to guess what it does.
// "name" says which row it belongs to, for people who use a screen reader.
export const EditButton = ({ name, ...props }: RowButtonProps) => (
  <button type="button" className={`${rowButton} hover:bg-band`} {...props}>
    <Pencil aria-hidden className="size-4" /> Change <span className="sr-only">{name}</span>
  </button>
);

export const DeleteButton = ({ name, ...props }: RowButtonProps) => (
  <button type="button" className={`${rowButton} text-danger! hover:bg-danger-soft`} {...props}>
    <Trash2 aria-hidden className="size-4" /> Delete <span className="sr-only">{name}</span>
  </button>
);

export const Stars = ({ count }: { count: number | null }) =>
  count === null ? (
    <span className="text-muted">Not rated</span>
  ) : (
    <span role="img" aria-label={`${count} star`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={`size-4 ${n <= count ? "fill-[#f0a030] text-[#f0a030]" : "fill-line text-line"}`} />
      ))}
    </span>
  );

export const YesNo = ({ value }: { value: boolean }) => (
  <span className={`inline-flex items-center gap-1.5 font-medium ${value ? "text-ink" : "text-muted"}`}>
    {value ? <Check aria-hidden className="size-4" /> : <X aria-hidden className="size-4" />}
    {value ? "Yes" : "No"}
  </span>
);

export const Filters = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center gap-2">{children}</div>
);

export const FilterSelect = (props: React.ComponentProps<"select"> & { "aria-label": string }) => (
  <select
    className={`min-h-11 rounded-box border px-4 text-sm font-medium ${props.value ? "border-ink bg-primary-soft" : "border-field bg-white hover:border-ink"}`}
    {...props}
  />
);

export const SearchField = ({ className = "", ...props }: React.ComponentProps<"input"> & { "aria-label": string }) => (
  <label className={`relative w-full max-w-xs ${className}`}>
    <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
    <input
      type="search"
      maxLength={100}
      className="min-h-11 w-full rounded-box border border-field bg-white pr-4 pl-10 text-sm hover:border-ink"
      {...props}
    />
  </label>
);

export const ActiveBadge = ({ isActive }: { isActive: boolean }) => (
  <Tag color={isActive ? "leaf" : "grey"}>{isActive ? "In use" : "Not in use"}</Tag>
);

type PagerProps = { page: number; limit: number; total: number; onChange: (page: number) => void };

export function Pager({ page, limit, total, onChange }: PagerProps) {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
      <span>
        {total} in total{lastPage > 1 && `, page ${page} of ${lastPage}`}
      </span>
      {lastPage > 1 && (
        <span className="flex gap-2">
          <Button disabled={page <= 1} onClick={() => onChange(page - 1)}>
            <ChevronLeft aria-hidden className="size-4" /> Previous
          </Button>
          <Button disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
            Next <ChevronRight aria-hidden className="size-4" />
          </Button>
        </span>
      )}
    </nav>
  );
}
