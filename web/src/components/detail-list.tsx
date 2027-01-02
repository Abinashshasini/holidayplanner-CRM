import { iconForLabel } from "@/lib/icons";
import { IconTile } from "./icon-tile";

type Item = readonly [label: string, value: React.ReactNode];

// The number of columns depends on the room this list gets, and not on the size of the screen.
// Facts that nobody filled in are one quiet line at the end, so they do not hide the others.
export function DetailList({ items }: { items: Item[] }) {
  const isKnown = ([, value]: Item) => value !== null && value !== undefined && value !== "";
  const known = items.filter(isKnown);
  const open = items.filter((item) => !isKnown(item));

  return (
    <div data-sheet className="@container rounded-box bg-white p-2 text-sm shadow-card">
      <dl className="grid @md:grid-cols-2 @3xl:grid-cols-3">
        {known.map(([label, value]) => {
          const icon = iconForLabel(label);
          return (
            <div key={label} className="flex items-center gap-3.5 px-3 py-2.5 sm:p-3.5">
              {icon && <IconTile icon={icon} />}
              <div className="min-w-0">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 font-medium break-words">{value}</dd>
              </div>
            </div>
          );
        })}
      </dl>
      {open.length > 0 && (
        <p className="px-3 py-2.5 text-muted sm:px-3.5">Not filled in yet: {open.map(([label]) => label.toLowerCase()).join(", ")}</p>
      )}
    </div>
  );
}
