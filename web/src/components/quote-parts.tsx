import { ArrowRight, CircleCheck, CircleX, Clock, MapPin, PencilLine, Send, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { formatDate, formatRupees, isExpired, plural, quoteNumber } from "@/lib/format";
import { quoteStatuses, type QuoteRow, type QuoteStatus } from "@/lib/types";
import { Avatar } from "./avatar";
import { ButtonLink } from "./button";
import { ActionsCell, Cell, Table } from "./list";
import { Tag, type TagColor } from "./tag";

const colors: Record<QuoteStatus, TagColor> = {
  draft: "sand",
  sent: "ink",
  accepted: "leaf",
  rejected: "grey",
};

const icons: Record<QuoteStatus, LucideIcon> = {
  draft: PencilLine,
  sent: Send,
  accepted: CircleCheck,
  rejected: CircleX,
};

export function QuoteBadge({ quote }: { quote: { status: QuoteStatus; validUntil: string } }) {
  if (isExpired(quote)) {
    return (
      <Tag color="late" icon={Clock}>
        Price ended
      </Tag>
    );
  }
  return (
    <Tag color={colors[quote.status]} icon={icons[quote.status]}>
      {quoteStatuses[quote.status]}
    </Tag>
  );
}

// "Puri, 2 nights" for each stop
const StopChips = ({ stops }: { stops: QuoteRow["stops"] }) => (
  <span className="mt-1.5 flex flex-wrap gap-1.5">
    {stops.map((stop, i) => (
      <span key={i} className="inline-flex items-center gap-1 rounded-full bg-band px-2.5 py-1 text-xs whitespace-nowrap">
        <MapPin aria-hidden className="size-3" />
        {stop.city}, {plural(stop.nights, "night")}
      </span>
    ))}
  </span>
);

export function QuoteTable({ rows, showCustomer = true }: { rows: QuoteRow[]; showCustomer?: boolean }) {
  return (
    <Table head={["Quote", ...(showCustomer ? ["Customer"] : []), "Trip", "Price", "Status", ""]}>
      {rows.map((row) => (
        <tr key={row.id}>
          <Cell className="whitespace-nowrap">
            <Link
              href={`/quotes/${row.id}`}
              className="text-base font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
            >
              {quoteNumber(row)}
            </Link>
            <span className="mt-1 block text-xs text-muted">{formatDate(row.createdAt.slice(0, 10))}</span>
          </Cell>
          {showCustomer && (
            <Cell>
              <div className="flex items-center gap-3">
                <Avatar name={row.customerName} />
                <div>
                  <span className="block font-medium">{row.customerName}</span>
                  <span className="block text-xs text-muted">{row.customerPhone}</span>
                </div>
              </div>
            </Cell>
          )}
          <Cell className="min-w-60">
            <span className="line-clamp-2 font-medium">{row.title}</span>
            <span className="block text-xs text-muted">
              {formatDate(row.startDate)}, {plural(row.nights, "night")}
            </span>
            <StopChips stops={row.stops} />
          </Cell>
          <Cell>
            <ul className="space-y-1.5">
              {row.options.map((option, i) => {
                const isOut = row.acceptedOption !== null && row.acceptedOption !== i;
                return (
                  <li key={i} className={`whitespace-nowrap ${isOut ? "text-muted line-through" : ""}`}>
                    <span className="font-medium">{formatRupees(option.total)}</span>{" "}
                    <span className="text-xs text-muted">{option.name}</span>
                  </li>
                );
              })}
            </ul>
          </Cell>
          <Cell>
            <QuoteBadge quote={row} />
          </Cell>
          <ActionsCell>
            <ButtonLink href={`/quotes/${row.id}`} variant="quiet" className="min-h-10! px-4!">
              Open <ArrowRight aria-hidden className="size-4" />
            </ButtonLink>
          </ActionsCell>
        </tr>
      ))}
    </Table>
  );
}
