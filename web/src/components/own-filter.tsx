"use client";

import { FilterSelect } from "./list";
import { useUser } from "./user-context";

type Props = { what: string; value: string; onChange: (value: string) => void };

// Sales start with their own work, and can look at the work of a colleague. An admin always sees everything.
export function OwnFilter({ what, value, onChange }: Props) {
  const me = useUser();
  if (me.isAdmin) return null;
  return (
    <FilterSelect aria-label="Whose" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">My {what}</option>
      <option value="all">Everybody’s {what}</option>
    </FilterSelect>
  );
}
