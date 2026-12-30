import { CircleCheck, CircleX, FileText, PhoneCall, Sparkles, type LucideIcon } from "lucide-react";
import { formatWhen, isFollowUpDue } from "@/lib/format";
import { statuses, type EnquiryDetails, type Status } from "@/lib/types";
import { Tag, type TagColor } from "./tag";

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

export function FollowUp({ enquiry }: { enquiry: EnquiryDetails }) {
  if (!enquiry.nextFollowUpAt) return <span className="text-muted">Not set</span>;
  const isDue = isFollowUpDue(enquiry);
  return (
    <span className={isDue ? "font-medium text-late" : ""}>
      {formatWhen(enquiry.nextFollowUpAt)}
      {isDue && <span className="block text-xs">Late</span>}
    </span>
  );
}
