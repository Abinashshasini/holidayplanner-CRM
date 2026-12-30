import type { LucideIcon } from "lucide-react";
import { IconTile } from "./icon-tile";

type Props = { title: string; icon: LucideIcon; children: React.ReactNode };

// Splits a long form into named parts
export const FormSection = ({ title, icon, children }: Props) => (
  <fieldset className="rounded-box border border-line p-5 pt-4">
    {/* float keeps the title inside the box: a normal legend sits on the border line */}
    <legend className="float-left mb-3 flex w-full items-center gap-2.5 text-lg font-semibold">
      <IconTile icon={icon} className="size-9 rounded-box" iconClass="size-4.5" />
      {title}
    </legend>
    <div className="clear-both space-y-4">{children}</div>
  </fieldset>
);
