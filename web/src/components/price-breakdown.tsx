import { formatRupees } from "@/lib/format";
import type { QuoteOption } from "@/lib/types";

const Row = ({ label, amount, strong = false }: { label: string; amount: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 ${strong ? "font-medium" : ""}`}>
    <dt className={strong ? "" : "text-muted"}>{label}</dt>
    <dd className="tabular-nums">{amount}</dd>
  </div>
);

export function PriceBreakdown({ option: { price, costs }, gstPercent }: { option: QuoteOption; gstPercent: number }) {
  return (
    <>
      <p className="text-4xl leading-none font-semibold">{formatRupees(price.total)}</p>
      <p className="mt-2 mb-5 text-sm text-muted">Customer pays this, with GST</p>
      <dl className="space-y-1.5 text-sm">
        <Row label="Price" amount={formatRupees(price.price)} />
        {price.discount > 0 && <Row label="Discount" amount={`− ${formatRupees(price.discount)}`} />}
        <Row label={`GST ${gstPercent}%`} amount={formatRupees(price.gst)} />
      </dl>
      {/* The API sends the costs only to an admin */}
      {costs && (
        <details className="mt-5 rounded-box bg-band px-4 py-3 text-sm">
          <summary className={`cursor-pointer font-medium ${costs.profit < 0 ? "text-danger" : ""}`}>
            {costs.profit < 0 ? "Loss" : "Profit"} {formatRupees(Math.abs(costs.profit))}
          </summary>
          <dl className="mt-3 space-y-1.5">
            <Row label="Hotels, our cost" amount={formatRupees(costs.hotelCost)} />
            <Row label="Vehicle, our cost" amount={formatRupees(costs.vehicleCost)} />
            <Row label="Hotel margin" amount={formatRupees(costs.hotelMargin)} />
            <Row label="Margin on the total" amount={formatRupees(costs.percentMargin)} />
          </dl>
        </details>
      )}
    </>
  );
}
