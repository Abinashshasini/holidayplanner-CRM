import { ChevronDown } from "lucide-react";
import { formatRupees } from "@/lib/format";
import type { QuoteOption } from "@/lib/types";

const Row = ({ label, amount }: { label: string; amount: string }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-muted">{label}</dt>
    <dd className="tabular-nums">{amount}</dd>
  </div>
);

export function PriceBreakdown({ option: { price, costs }, gstPercent }: { option: QuoteOption; gstPercent: number }) {
  const { calculated, quoted, discount } = price;
  const isNew = calculated !== undefined && quoted !== undefined; // see the note at QuoteOption
  const adjusted = costs ? costs.profit - costs.hotelMargin - costs.percentMargin : 0;

  return (
    <>
      <p className="text-4xl leading-none font-semibold">{formatRupees(price.total)}</p>
      <p className="mt-2 mb-5 text-sm text-muted">Customer pays this, with GST</p>
      <dl className="space-y-1.5 text-sm">
        <Row label="Price" amount={formatRupees(isNew ? calculated : (price.price ?? 0))} />
        {isNew && quoted > calculated && <Row label="Rounded up" amount={`+ ${formatRupees(quoted - calculated)}`} />}
        {discount > 0 && <Row label="Discount" amount={`− ${formatRupees(discount)}`} />}
        <Row label={isNew ? `GST ${gstPercent}%, already inside` : `GST ${gstPercent}%`} amount={formatRupees(price.gst)} />
      </dl>
      {/* The API sends the costs only to an admin */}
      {costs && (
        <details className="group mt-5 rounded-box bg-band px-4 py-3 text-sm">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden ${costs.profit < 0 ? "text-danger" : ""}`}
          >
            {costs.profit < 0 ? "Loss" : "Profit"} {formatRupees(Math.abs(costs.profit))}
            <ChevronDown aria-hidden className="size-4.5 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <dl className="mt-3 space-y-1.5">
            <Row label="Hotels, our cost" amount={formatRupees(costs.hotelCost)} />
            <Row label="Vehicle, our cost" amount={formatRupees(costs.vehicleCost)} />
            <Row label="Hotel margin" amount={formatRupees(costs.hotelMargin)} />
            <Row label="Margin on the total" amount={formatRupees(costs.percentMargin)} />
            {adjusted !== 0 && (
              <Row label="Rounding and discount" amount={`${adjusted > 0 ? "+" : "−"} ${formatRupees(Math.abs(adjusted))}`} />
            )}
          </dl>
        </details>
      )}
    </>
  );
}
