import type { LucideIcon } from "lucide-react";

// A soft colour with dark text, so many tags on one page stay calm
const colors = {
  late: "bg-late-soft text-late",
  orange: "bg-primary-soft text-primary-dark",
  ink: "bg-ink text-white",
  mist: "bg-mist-soft text-mist-ink",
  sand: "bg-sand text-sand-ink",
  leaf: "bg-leaf-soft text-leaf-ink",
  grey: "bg-line text-muted",
};

export type TagColor = keyof typeof colors;

type Props = { color?: TagColor; icon?: LucideIcon; children: React.ReactNode };

export const Tag = ({ color = "grey", icon: Icon, children }: Props) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs leading-none font-medium whitespace-nowrap ${colors[color]}`}
  >
    {Icon && <Icon aria-hidden className="size-3" strokeWidth={2.25} />}
    {children}
  </span>
);
