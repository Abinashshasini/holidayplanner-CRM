import { CircleCheck, CircleX, FileText, PhoneCall, Sparkles, UserPlus, UserRound, type LucideIcon } from "lucide-react";
import { formatWhen, isFollowUpDue } from "@/lib/format";
import { isNewFor, isWaiting } from "@/lib/sharing";
import { statuses, type Enquiry, type EnquiryDetails, type Status } from "@/lib/types";
import { Button } from "./button";
import { Tag, type TagColor } from "./tag";
import { useUser } from "./user-context";

const colors: Record<Status, TagColor> = {
  new: "orange",
  contacted: "mist",
  quoted: "ink",
  won: "leaf",
  lost: "grey",
};

export const statusIcons: Record<Status, LucideIcon> = {
  new: Sparkles,
  contacted: PhoneCall,
  quoted: FileText,
  won: CircleCheck,
  lost: CircleX,
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <Tag color={colors[status]} icon={statusIcons[status]}>
    {statuses[status]}
  </Tag>
);

// Shown until the person opens the enquiry for the first time
export function NewForYou({ enquiry }: { enquiry: EnquiryDetails }) {
  const me = useUser();
  return isNewFor(me.id, enquiry) ? <Tag color="orange">New for you</Tag> : null;
}

// "Sita Das", or "Ravi (switched off)", or "Nobody yet"
export const personName = (enquiry: Enquiry) =>
  enquiry.assignedToName ? `${enquiry.assignedToName}${enquiry.assignedToIsActive ? "" : " (switched off)"}` : "Nobody yet";

// Who looks after it. An admin can press it to give it to someone else.
export function LookedAfterBy({ enquiry, onGive }: { enquiry: Enquiry; onGive?: () => void }) {
  if (!onGive) return <span className={enquiry.assignedTo ? "" : "text-muted"}>{personName(enquiry)}</span>;
  return isWaiting(enquiry) ? (
    <Button onClick={onGive} className="min-h-10! border-primary! px-3.5! text-primary-dark!">
      <UserPlus aria-hidden className="size-4" /> Give to…
      <span className="sr-only"> someone: {enquiry.customerName}</span>
    </Button>
  ) : (
    <Button
      onClick={onGive}
      title="Give to someone else"
      className="-ml-3 min-h-10! border-transparent! bg-transparent! px-3! hover:bg-line/60!"
    >
      <UserRound aria-hidden className="size-4 text-muted" /> {personName(enquiry)}
      <span className="sr-only">. Give {enquiry.customerName} to someone else</span>
    </Button>
  );
}

export function FollowUp({ enquiry }: { enquiry: EnquiryDetails }) {
  if (!enquiry.nextFollowUpAt) {
    const isFinished = enquiry.status === "won" || enquiry.status === "lost";
    return <span className="text-muted">{isFinished ? "Not needed" : "Not set"}</span>;
  }
  const isDue = isFollowUpDue(enquiry);
  return (
    <span className={isDue ? "font-medium text-late" : ""}>
      {formatWhen(enquiry.nextFollowUpAt)}
      {isDue && <span className="block text-xs">Late</span>}
    </span>
  );
}
