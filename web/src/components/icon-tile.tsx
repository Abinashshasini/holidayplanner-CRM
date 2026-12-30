import type { LucideIcon } from "lucide-react";
import { tones, type Tone } from "@/lib/tones";

type Props = { icon: LucideIcon; tone?: Tone; className?: string; iconClass?: string };

export const IconTile = ({ icon: Icon, tone = "plain", className = "size-10 rounded-box", iconClass = "size-5" }: Props) => (
  <span aria-hidden className={`grid shrink-0 place-items-center ${tones[tone]} ${className}`}>
    <Icon className={iconClass} strokeWidth={1.75} />
  </span>
);
