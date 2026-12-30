import { Check } from "lucide-react";
import { statuses, type Status } from "@/lib/types";

const steps: Status[] = ["new", "contacted", "quoted", "won"];

// How far this customer is, from the first call to the booking
export function StatusLine({ status }: { status: Status }) {
  const current = steps.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
      {steps.map((step, i) => {
        const isDone = i < current || status === "won";
        const isCurrent = i === current && status !== "won";
        return (
          <li key={step} aria-current={isCurrent ? "step" : undefined}>
            <span aria-hidden className={`mb-2.5 block h-1.5 rounded-full ${isDone ? "bg-leaf" : isCurrent ? "bg-primary" : "bg-line"}`} />
            <span className={`flex items-center gap-1.5 text-sm ${isDone || isCurrent ? "font-medium" : "text-muted"}`}>
              {isDone && <Check aria-label="Done" className="size-4 shrink-0 text-leaf" />}
              {statuses[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
