"use client";

import { Button, ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/list";

// Shown when a page breaks because of a mistake in our code. Next.js needs this file name.
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <EmptyState>
      <h1 className="text-lg text-ink">Something went wrong on this page</h1>
      <p className="mt-1 mb-5">What you saved is safe. Try again, or go to Home.</p>
      <span className="flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <ButtonLink href="/home">Go to Home</ButtonLink>
      </span>
    </EmptyState>
  );
}
