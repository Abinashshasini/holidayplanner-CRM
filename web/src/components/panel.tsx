import type { LucideIcon } from "lucide-react";

type Props = {
  id?: string; // for a link that jumps here
  title: string;
  hint?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  flush?: boolean; // for a table or a list of details: it fills the card from edge to edge
  children: React.ReactNode;
  className?: string;
};

// One section of a page: a white card with its title on top.
// A table is a card too when it stands alone. Inside a flush Panel, "data-sheet" lets us switch that off.
export function Panel({ id, title, hint, icon: Icon, action, flush = false, children, className = "" }: Props) {
  return (
    <section id={id} className={`scroll-mt-24 rounded-box bg-white shadow-card ${className}`}>
      <header className="flex min-h-15 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-2.5">
          {Icon && <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />}
          <div>
            <h2 className="text-lg leading-tight font-semibold">{title}</h2>
            {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className={flush ? "**:data-sheet:rounded-t-none **:data-sheet:shadow-none" : "p-5"}>{children}</div>
    </section>
  );
}
