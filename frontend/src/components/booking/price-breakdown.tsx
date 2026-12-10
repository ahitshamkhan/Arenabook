import type { Quote } from "@/lib/api/models";
import { formatMoney } from "@/lib/money";

/** Price lines and total for dark cards. Takes a quote or a booking. */
export function PriceBreakdown({ price }: { price: Pick<Quote, "price_lines" | "total"> }) {
  const weekend = price.price_lines.some((l) => l.label === "Weekend rate");
  return (
    <div className="mt-6 text-sm" aria-live="polite">
      <ul className="flex flex-col gap-3">
        {price.price_lines.map((line) => (
          <li key={line.label} className="flex items-baseline justify-between gap-4">
            <span>
              <span className="font-semibold">{line.label}</span>
              <span className="block text-xs text-sidebar-muted-foreground">
                {line.hours} hr × {formatMoney(line.rate)}
              </span>
            </span>
            <span className="font-semibold whitespace-nowrap">{formatMoney(line.amount)}</span>
          </li>
        ))}
      </ul>
      {weekend ? (
        <p className="mt-4 rounded-xl bg-accent/10 px-4 py-3 text-xs text-accent">
          The weekend rate applies from Saturday 00:00 to Monday 00:00, Islamabad time.
        </p>
      ) : null}
      <p className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-black/40 px-5 py-4">
        <span className="text-xs font-bold tracking-[0.08em] text-accent uppercase">Total</span>
        <span className="font-display text-4xl leading-none tracking-wide text-accent">{formatMoney(price.total)}</span>
      </p>
    </div>
  );
}
