import { CircleCheck, CircleX, Clock, History, PencilLine, Send, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { formatDate, formatPhone, formatRupees, isExpired, plural, quoteNumber } from "@/lib/format";
import { quoteStatuses, type QuoteRow, type QuoteStatus } from "@/lib/types";
import { Cell, OpenCell, PersonCell, Row, Table } from "./list";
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

type BadgeProps = { quote: { status: QuoteStatus; validUntil: string }; isReplaced?: boolean };

export function QuoteBadge({ quote, isReplaced = false }: BadgeProps) {
  if (isReplaced) return <Tag icon={History}>Older version</Tag>;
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

// A newer version took the place of this one. The customer did not say no to the trip.
export const isReplaced = (row: QuoteRow, rows: QuoteRow[]) =>
  row.status === "rejected" && rows.some((other) => other.number === row.number && other.version > row.version);

// After a yes, only the chosen price counts. Before that, every choice does.
function Prices({ row }: { row: QuoteRow }) {
  const options = row.acceptedOption === null ? row.options : [row.options[row.acceptedOption]];
  return (
    <ul className="space-y-0.5 @max-4xl/table:flex @max-4xl/table:flex-wrap @max-4xl/table:gap-x-5">
      {options.map((option, i) => (
        <li key={i} className="whitespace-nowrap">
          <span className="font-medium tabular-nums">{formatRupees(option.total)}</span>{" "}
          <span className="text-[0.8125rem] text-muted">{option.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function QuoteTable({ rows, showCustomer = true }: { rows: QuoteRow[]; showCustomer?: boolean }) {
  return (
    <Table head={[...(showCustomer ? ["Customer"] : []), "Trip", "Price", "Quote", "Status", ""]}>
      {rows.map((row) => {
        const href = `/quotes/${row.id}`;
        return (
          <Row key={row.id} href={href}>
            {showCustomer && (
              <PersonCell name={row.customerName} href={href}>
                {formatPhone(row.customerPhone)}
              </PersonCell>
            )}
            <Cell className="@4xl/table:min-w-56">
              <span className="line-clamp-2 font-medium">
                {showCustomer ? (
                  row.title
                ) : (
                  <Link href={href} className="underline-offset-4 group-hover:underline">
                    {row.title}
                  </Link>
                )}
              </span>
              <span className="block text-[0.8125rem] text-muted">
                {formatDate(row.startDate)}, {plural(row.nights, "night")}
              </span>
            </Cell>
            <Cell>
              <Prices row={row} />
            </Cell>
            <Cell className="whitespace-nowrap @max-4xl/table:text-[0.8125rem] @max-4xl/table:text-muted">
              <span className="@4xl/table:block">{quoteNumber(row)}</span>
              <span className="@4xl/table:hidden">, </span>
              <span className="text-[0.8125rem] text-muted">{formatDate(row.createdAt.slice(0, 10))}</span>
            </Cell>
            <Cell onPhone="corner">
              <QuoteBadge quote={row} isReplaced={isReplaced(row, rows)} />
            </Cell>
            <OpenCell href={href} name={quoteNumber(row)} />
          </Row>
        );
      })}
    </Table>
  );
}
