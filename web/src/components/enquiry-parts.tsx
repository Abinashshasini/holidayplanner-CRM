import { formatDateTime, isFollowUpDue } from "@/lib/format";
import { statuses, type EnquiryDetails, type Status } from "@/lib/types";

const colors: Record<Status, string> = {
  new: "bg-marigold-soft text-marigold-ink",
  contacted: "bg-lagoon-soft text-lagoon",
  quoted: "bg-[#e6eaf8] text-[#33478f]",
  won: "bg-[#dff1e1] text-[#1d6530]",
  lost: "bg-line text-muted",
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${colors[status]}`}>{statuses[status]}</span>
);

export function FollowUp({ enquiry }: { enquiry: EnquiryDetails }) {
  if (!enquiry.nextFollowUpAt) return <span className="text-muted">Not set</span>;
  const isDue = isFollowUpDue(enquiry);
  return (
    <span className={isDue ? "font-semibold text-marigold-ink" : ""}>
      {formatDateTime(enquiry.nextFollowUpAt)}
      {isDue && <span className="block text-xs">Due now</span>}
    </span>
  );
}
