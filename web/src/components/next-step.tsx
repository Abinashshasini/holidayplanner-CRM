import { ArrowRight } from "lucide-react";

type Props = { title: string; children?: React.ReactNode; actions: React.ReactNode };

// The one orange card on a page. It always says what to do now.
export const NextStep = ({ title, children, actions }: Props) => (
  <section aria-label="What to do now" className="rounded-box bg-primary-soft p-6 ring-1 ring-primary/35">
    <p className="flex items-center gap-2 text-sm font-medium text-primary-dark">
      <ArrowRight aria-hidden className="size-4" /> What to do now
    </p>
    <h2 className="mt-2 text-2xl leading-tight font-semibold">{title}</h2>
    {children && <div className="mt-1.5 max-w-prose text-ink/80">{children}</div>}
    <div className="mt-5 flex flex-wrap gap-2.5">{actions}</div>
  </section>
);
