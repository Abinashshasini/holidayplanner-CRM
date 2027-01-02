import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import type { Dashboard } from "@/lib/types";

const steps: { key: keyof Dashboard["setup"]; title: string; href: string }[] = [
  { key: "hotelRates", title: "Hotels and room prices", href: "/hotels" },
  { key: "vehicles", title: "Vehicles", href: "/vehicles" },
  { key: "dayTemplates", title: "Ready-made days", href: "/day-templates" },
  { key: "paymentDetails", title: "Payment details", href: "/settings#payment" },
];

// Shown to an admin until everything a quote needs is filled in
export function SetupSteps({ setup }: { setup: Dashboard["setup"] }) {
  const done = steps.filter((step) => setup[step.key]).length;
  if (done === steps.length) return null;
  return (
    <section className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-box bg-white shadow-card px-6 py-4">
      <h2 className="mr-auto text-sm font-medium">
        Finish setting up <span className="ml-1 text-muted">{`${done} of ${steps.length} done`}</span>
      </h2>
      <ul className="flex flex-wrap gap-2 text-sm">
        {steps.map(({ key, title, href }) => (
          <li key={key}>
            {setup[key] ? (
              <span className="flex h-10 items-center gap-1.5 rounded-full px-3 text-muted">
                <Check aria-hidden className="size-4 text-leaf" />
                {title}
                <span className="sr-only">done</span>
              </span>
            ) : (
              <Link
                href={href}
                className="flex h-10 items-center gap-1.5 rounded-box bg-primary px-4 font-medium text-white hover:bg-primary-dark"
              >
                {title}
                <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
