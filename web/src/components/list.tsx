"use client";

import { ArrowRight, ChevronLeft, ChevronRight, CircleAlert, Pencil, Search, Star, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ApiState } from "@/lib/use-api";
import { EmptyArt } from "./art/page-art";
import { Avatar } from "./avatar";
import { Button, ButtonLink } from "./button";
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

// For a search or a filter that finds nothing. There is always a way back to the full list.
// "onEverybody" is for sales, who search in their own work first.
type NoMatchProps = { what: string; onClear: () => void; onEverybody?: () => void };

export const NoMatch = ({ what, onClear, onEverybody }: NoMatchProps) => (
  <>
    <p className="mb-4">
      No {what} {onEverybody ? "of yours " : ""}matches your search.
    </p>
    <span className="flex flex-wrap justify-center gap-2">
      {onEverybody && (
        <Button variant="primary" onClick={onEverybody}>
          Look at everybody’s
        </Button>
      )}
      <Button onClick={onClear}>Show all</Button>
    </span>
  </>
);

type DataViewProps<T> = {
  state: ApiState<T>;
  isEmpty?: (data: T) => boolean;
  empty?: React.ReactNode;
  children: (data: T) => React.ReactNode;
};

// Shows one of: loading, an error, "nothing here yet", or the data
export function DataView<T>({ state, isEmpty, empty, children }: DataViewProps<T>) {
  const pathname = usePathname();
  if (state.isMissing) {
    // "/quotes/123" belongs to the list "/quotes"
    return (
      <EmptyState>
        <p className="text-lg font-medium text-ink">We cannot find this page</p>
        <p className="mt-1 mb-5">It may be deleted, or the address is wrong.</p>
        <ButtonLink href={`/${pathname.split("/")[1]}`}>Go back to the list</ButtonLink>
      </EmptyState>
    );
  }
  if (state.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-box bg-white p-8 text-center shadow-card">
        <CircleAlert aria-hidden className="size-8 text-danger" />
        <p className="text-danger">{state.error}</p>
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

// White paper with thin lines, and nothing else.
// Where the columns do not fit, like on a phone or a tablet, every row becomes a small card and nothing is cut off.
// It looks at its own width ("@4xl/table") and not at the screen, because the menu takes room too.
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div data-sheet className="@container/table relative overflow-x-auto rounded-box bg-white shadow-card">
      <table className="w-full border-separate border-spacing-0 text-left text-sm @max-4xl/table:block">
        <thead className="@max-4xl/table:hidden">
          <tr>
            {head.map((label, i) => (
              <th
                key={i}
                scope="col"
                className="border-b border-line px-4 py-3 text-[0.8125rem] font-medium whitespace-nowrap text-muted first:pl-5 last:pr-5"
              >
                {label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="@max-4xl/table:block @max-4xl/table:divide-y @max-4xl/table:divide-line @4xl/table:[&>tr:last-child>td]:border-b-0">
          {children}
        </tbody>
      </table>
    </div>
  );
}

// With "href", the whole row opens that page. The name in the row is a link too, for the keyboard and for a new tab.
export function Row({ href, children }: { href?: string; children: React.ReactNode }) {
  const router = useRouter();

  function open(event: React.MouseEvent<HTMLTableRowElement>) {
    if (!href) return;
    if ((event.target as HTMLElement).closest("a, button, label")) return; // these do their own thing
    if (window.getSelection()?.toString()) return; // someone is copying a phone number
    if (event.ctrlKey || event.metaKey) window.open(href, "_blank");
    else router.push(href);
  }

  return (
    <tr
      onClick={open}
      className={`group transition-colors hover:bg-band @max-4xl/table:grid @max-4xl/table:grid-cols-[minmax(0,1fr)_auto] @max-4xl/table:gap-x-4 @max-4xl/table:gap-y-2 @max-4xl/table:p-4 ${href ? "cursor-pointer" : ""}`}
    >
      {children}
    </tr>
  );
}

type CellProps = Omit<React.ComponentProps<"td">, "children"> & {
  label?: string; // written before the value on a phone, where the column has no name
  onPhone?: "corner" | "hide"; // the top right corner of the card, or not there at all
  children?: React.ReactNode;
};

const phonePlace = {
  corner: "@max-4xl/table:col-start-2 @max-4xl/table:row-start-1 @max-4xl/table:text-right",
  hide: "@max-4xl/table:hidden",
};

export const Cell = ({ label, onPhone, className = "", children, ...props }: CellProps) => (
  <td
    className={`align-middle @max-4xl/table:block @4xl/table:border-b @4xl/table:border-line @4xl/table:px-4 @4xl/table:py-3 @4xl/table:first:pl-5 @4xl/table:last:pr-3 ${onPhone ? phonePlace[onPhone] : "@max-4xl/table:not-first:col-span-full"} ${className}`}
    {...props}
  >
    {label && <span className="mr-1.5 text-muted normal-nums @4xl/table:hidden">{label}</span>}
    {children}
  </td>
);

export const ActionsCell = ({ children }: { children: React.ReactNode }) => (
  <Cell className="@4xl/table:py-2!">
    <div className="flex items-center gap-1.5 @max-4xl/table:-ml-3 @4xl/table:justify-end">{children}</div>
  </Cell>
);

// The same "Open" in every list. On a phone the whole card opens, so the word is not needed.
export const OpenButton = ({ href, name }: { href: string; name: string }) => (
  <ButtonLink href={href} variant="quiet" className="min-h-10! px-4! @max-4xl/table:hidden!">
    Open <span className="sr-only">{name}</span> <ArrowRight aria-hidden className="size-4" />
  </ButtonLink>
);

export const OpenCell = (props: { href: string; name: string }) => (
  <Cell onPhone="hide" className="text-right @4xl/table:py-2!">
    <OpenButton {...props} />
  </Cell>
);

// A picture of the initials, the name and one line under it. It starts most rows.
type PersonCellProps = { name: string; href?: string; before?: React.ReactNode; children?: React.ReactNode };

export const PersonCell = ({ name, href, before, children }: PersonCellProps) => (
  <Cell>
    <div className="flex items-center gap-3">
      {before}
      <Avatar name={name} />
      <div className="min-w-0">
        {href ? (
          <Link href={href} className="font-medium underline-offset-4 group-hover:underline">
            {name}
          </Link>
        ) : (
          <span className="font-medium">{name}</span>
        )}
        {children && <span className="block text-[0.8125rem] break-words text-muted">{children}</span>}
      </div>
    </div>
  </Cell>
);

type RowButtonProps = Omit<React.ComponentProps<"button">, "children"> & { name: string };
type ActionProps = RowButtonProps & { icon: LucideIcon; label: string; isDanger?: boolean };

// A word next to the icon, so nobody has to guess what it does.
// "name" says which row it belongs to, for people who use a screen reader.
export const RowButton = ({ icon: Icon, label, name, isDanger = false, ...props }: ActionProps) => (
  <button
    type="button"
    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-box px-3 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-50 ${isDanger ? "text-danger hover:bg-danger-soft" : "hover:bg-line/60"}`}
    {...props}
  >
    <Icon aria-hidden className="size-4" /> {label} <span className="sr-only">{name}</span>
  </button>
);

export const EditButton = (props: RowButtonProps) => <RowButton icon={Pencil} label="Change" {...props} />;
export const DeleteButton = (props: RowButtonProps) => <RowButton icon={Trash2} label="Delete" isDanger {...props} />;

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

export const Filters = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center gap-2">{children}</div>
);

// A dropdown that is not on its normal value turns orange, so nobody forgets that the list is shorter
export const FilterSelect = ({ className = "", ...props }: React.ComponentProps<"select"> & { "aria-label": string }) => (
  <select
    className={`min-h-11 rounded-box border px-4 text-sm font-medium max-sm:min-w-0 max-sm:flex-1 max-sm:basis-[45%] ${props.value ? "border-primary bg-primary-soft" : "border-field bg-white hover:border-ink"} ${className}`}
    {...props}
  />
);

type SearchProps = { label: string; placeholder: string; value: string; onSearch: (text: string) => void };

// Waits until typing stops, so there is one request and not one per letter
export function SearchField({ label, placeholder, value, onSearch }: SearchProps) {
  const [text, setText] = useState(value);
  const [known, setKnown] = useState(value);
  const [sent, setSent] = useState(value);

  // The list was changed from outside, with "Show all" or the Back button
  if (known !== value) {
    setKnown(value);
    if (value !== sent) {
      setSent(value);
      setText(value);
    }
  }

  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => {
      setSent(text.trim());
      onSearch(text.trim());
    }, 300);
    return () => clearTimeout(timer);
    // Only typing starts the timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <label className="relative w-full sm:w-auto sm:max-w-xs sm:min-w-52 sm:flex-1">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-11 w-full rounded-box border border-field bg-white pr-3 pl-10 text-sm placeholder:text-muted hover:border-ink"
      />
    </label>
  );
}

type SegmentsProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
};

// Two or three choices next to each other. You see all of them without opening anything.
export function Segments<T extends string>({ label, value, options, onChange }: SegmentsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-box border border-field bg-white p-1">
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`flex h-8.5 items-center gap-1.5 rounded-[0.4rem] px-3.5 text-sm font-medium transition-colors ${value === option ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
        >
          {Icon && <Icon aria-hidden className="size-4" />}
          {text}
        </button>
      ))}
    </div>
  );
}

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
