"use client";

import type { ApiState } from "@/lib/use-api";
import { Button } from "./button";

type HeaderProps = { title: string; description?: string; children?: React.ReactNode };

export function PageHeader({ title, description, children }: HeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

type DataViewProps<T> = {
  state: ApiState<T>;
  isEmpty?: (data: T) => boolean;
  empty?: string;
  children: (data: T) => React.ReactNode;
};

// Shows one of: loading, an error, "nothing here yet", or the data
export function DataView<T>({ state, isEmpty, empty, children }: DataViewProps<T>) {
  if (state.error) {
    return (
      <div role="alert" className="rounded-lg border border-line bg-white p-8 text-center">
        <p className="mb-3 text-sm text-danger">{state.error}</p>
        <Button onClick={state.reload}>Try again</Button>
      </div>
    );
  }
  if (state.data === undefined) {
    return <p className="p-8 text-center text-sm text-muted">Loading…</p>;
  }
  if (isEmpty?.(state.data)) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
        {empty}
      </p>
    );
  }
  return (
    <div aria-busy={state.loading} className={state.loading ? "opacity-60" : ""}>
      {children(state.data)}
    </div>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="relative overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full text-left text-sm tabular-nums">
        <thead className="border-b border-line text-muted">
          <tr>
            {head.map((label, i) => (
              <th key={i} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                {label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export const Cell = ({ className = "", ...props }: React.ComponentProps<"td">) => (
  <td className={`px-4 py-3 align-top ${className}`} {...props} />
);

export const ActionsCell = ({ children }: { children: React.ReactNode }) => (
  <Cell className="py-1!">
    <div className="flex justify-end gap-3">{children}</div>
  </Cell>
);

export const Filters = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-center gap-2">{children}</div>
);

export const FilterSelect = (props: React.ComponentProps<"select"> & { "aria-label": string }) => (
  <select className="min-h-9 rounded-md border border-line bg-white px-2.5 py-1.5 text-sm" {...props} />
);

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${isActive ? "bg-lagoon-soft text-lagoon" : "bg-line text-muted"}`}>
      {isActive ? "Active" : "Off"}
    </span>
  );
}

type PagerProps = { page: number; limit: number; total: number; onChange: (page: number) => void };

export function Pager({ page, limit, total, onChange }: PagerProps) {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
      <span>
        {total} in total, page {page} of {lastPage}
      </span>
      <span className="flex gap-2">
        <Button disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </span>
    </nav>
  );
}
