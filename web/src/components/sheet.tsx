import { Search } from "lucide-react";

// One white page to read and write on, with calm margins, like a sheet of paper
export const Sheet = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto max-w-4xl rounded-box bg-white px-4 py-6 shadow-card sm:px-12 sm:py-10">{children}</div>
);

type HeaderProps = { title: string; description: string; children?: React.ReactNode };

export const SheetHeader = ({ title, description, children }: HeaderProps) => (
  <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div>
      <h1 className="text-3xl leading-tight">{title}</h1>
      <p className="mt-1.5 max-w-prose text-muted">{description}</p>
    </div>
    {children}
  </header>
);

type FinderProps = { label: string; value: string; onChange: (value: string) => void };

export const Finder = ({ label, value, onChange }: FinderProps) => (
  <label className="relative mb-4 block">
    <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" />
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-11 w-full rounded-box border border-field/60 bg-white pr-3 pl-11 placeholder:text-muted hover:border-ink"
    />
  </label>
);

// A box to type in, inside a sheet
export const sheetInput = "h-11 min-w-0 rounded-box border border-field bg-white px-3.5 placeholder:text-muted hover:border-ink";
