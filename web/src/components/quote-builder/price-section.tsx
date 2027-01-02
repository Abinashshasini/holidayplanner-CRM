"use client";

import { IndianRupee } from "lucide-react";
import { TextField } from "@/components/form";
import { Panel } from "@/components/panel";
import { PriceBreakdown } from "@/components/price-breakdown";
import { useUser } from "@/components/user-context";
import { formatRupees } from "@/lib/format";
import { changeAt } from "@/lib/day-plan";
import { type OptionDraft } from "@/lib/quote-draft";
import type { SectionProps } from "./quote-builder";
import { RoundUp } from "./round-up";
import type { Preview } from "./use-preview";

export function PriceSection({ draft, update, data, preview, waitsFor }: SectionProps & { preview: Preview; waitsFor?: string }) {
  const { isAdmin } = useUser();
  const change = (index: number, values: Partial<OptionDraft>) =>
    update((old) => ({ ...old, options: changeAt(old.options, index, values) }));

  return (
    <div id="price" className="scroll-mt-28">
      <Panel title="Price" icon={IndianRupee} hint="It is worked out for you.">
        {waitsFor ? (
          <p className="text-muted">The price shows here when you are done above. Next: {waitsFor.toLowerCase()}.</p>
        ) : (
          <>
            {preview.error && (
              <p role="alert" className="mb-4 rounded-box bg-danger-soft px-4 py-3 text-danger">
                {preview.error}
              </p>
            )}
            <div className={`grid gap-5 ${draft.options.length > 1 ? "md:grid-cols-2" : ""}`} aria-busy={preview.loading}>
              {draft.options.map((option, i) => {
                const item = preview.data?.[i];
                const priced = item && item.error === undefined ? item : undefined;
                const isOverLimit = !isAdmin && priced !== undefined && option.discount > priced.maxDiscount;
                return (
                  <section key={i} className={`rounded-box border border-line p-5 ${preview.loading ? "opacity-60" : ""}`}>
                    <h3 className="mb-3 font-medium">{option.name}</h3>
                    {!item && <p className="text-muted">{preview.error ? "No price yet." : "Working out the price…"}</p>}
                    {item?.error !== undefined && (
                      <p role="alert" className="text-danger">
                        {item.error}
                      </p>
                    )}
                    {priced && <PriceBreakdown option={priced.option} gstPercent={data.defaults.gstPercent} />}
                    {priced?.option.price.calculated !== undefined && (
                      <div className="mt-5 border-t border-line pt-5">
                        <RoundUp
                          name={`option-${i}-round-to`}
                          calculated={priced.option.price.calculated}
                          value={option.roundTo}
                          onChange={(roundTo) => change(i, { roundTo })}
                        />
                      </div>
                    )}
                    <div className="mt-5">
                      <TextField
                        label="Discount (₹)"
                        name={`option-${i}-discount`}
                        inputMode="numeric"
                        value={option.discount === 0 ? "" : option.discount}
                        placeholder="0"
                        aria-invalid={isOverLimit}
                        onChange={(event) => change(i, { discount: Math.min(Number(event.target.value.replace(/\D/g, "")), 99_999_999) })}
                        hint={
                          priced &&
                          (isAdmin
                            ? `Sales can give up to ${formatRupees(priced.maxDiscount)}. You have no limit.`
                            : `You can give up to ${formatRupees(priced.maxDiscount)}.`)
                        }
                      />
                      {isOverLimit && (
                        <p role="alert" className="mt-1 text-sm font-medium text-danger">
                          This is more than you can give. Ask an admin.
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
