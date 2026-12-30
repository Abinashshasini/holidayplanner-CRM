import { iconForLabel } from "@/lib/icons";
import { IconTile } from "./icon-tile";

type Item = readonly [label: string, value: React.ReactNode];

export function DetailList({ items }: { items: Item[] }) {
  return (
    <dl data-sheet className="grid overflow-hidden rounded-box bg-white p-2 text-sm shadow-card sm:grid-cols-2 xl:grid-cols-3">
      {items.map(([label, value]) => {
        const icon = iconForLabel(label);
        return (
          <div key={label} className="flex items-center gap-3.5 p-4">
            {icon && <IconTile icon={icon} />}
            <div className="min-w-0">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-0.5 font-medium break-words">{value ?? <span className="font-normal text-muted">Not set</span>}</dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}
