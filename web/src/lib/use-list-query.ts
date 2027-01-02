"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

// The last address of each list, like "/quotes?status=sent". The "All quotes" link goes back there.
const lastAddress = new Map<string, string>();
export const listAddress = (path: string) => lastAddress.get(path) ?? path;

// Keeps the search, the filters and the page number in the address.
// So the Back button, a reload and a shared link all show the same list again.
export function useListQuery<T extends Record<string, string>>(defaults: T) {
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = Object.fromEntries(Object.entries(defaults).map(([name, start]) => [name, params.get(name) ?? start])) as T;
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);

  useEffect(() => {
    const text = params.toString();
    lastAddress.set(pathname, text ? `${pathname}?${text}` : pathname);
  }, [pathname, params]);

  function write(change: Record<string, string>) {
    const next = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(change)) {
      // A normal value stays out of the address, so it is short
      if (value === (defaults[name] ?? "")) next.delete(name);
      else next.set(name, value);
    }
    const text = next.toString();
    window.history.replaceState(null, "", text ? `${pathname}?${text}` : pathname);
  }

  return {
    filters,
    page,
    isFiltered: Object.keys(defaults).some((name) => filters[name] !== defaults[name]),
    // Another filter starts again on page 1
    setFilters: (change: Partial<T>) => write({ ...(change as Record<string, string>), page: "" }),
    setPage: (next: number) => write({ page: next === 1 ? "" : String(next) }),
    clear: () => write({ ...defaults, page: "" }),
  };
}
