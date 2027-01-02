"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { listAddress } from "@/lib/use-list-query";

// "All quotes" on top of a page. It keeps the search and the filters of the list you came from.
export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link
    href={listAddress(href)}
    className="-mt-1.5 mb-3.5 inline-flex min-h-9 items-center gap-2 text-sm underline-offset-4 hover:underline"
  >
    <ArrowLeft aria-hidden className="size-4" /> {children}
  </Link>
);
