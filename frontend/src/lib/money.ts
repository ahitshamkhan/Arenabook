/**
 * Money helpers (pure). Amounts travel as decimal strings ("1500.00") and are
 * converted to integer paisa for arithmetic, so no float rounding creeps in.
 */
import type { Money } from "@/lib/api/types";

const AMOUNT_RE = /^\d{1,9}(\.\d{1,2})?$/;

/** True for a non-negative decimal string with at most 2 decimal places. */
export function isValidAmount(amount: unknown): amount is string {
  return typeof amount === "string" && AMOUNT_RE.test(amount);
}

/** "1500.5" -> 150050. Assumes isValidAmount(amount). */
export function toPaisa(amount: string): number {
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** 150050 -> "1500.50". */
export function fromPaisa(paisa: number): string {
  const rounded = Math.round(paisa);
  return `${Math.floor(rounded / 100)}.${String(rounded % 100).padStart(2, "0")}`;
}

export function pkr(paisa: number): Money {
  return { amount: fromPaisa(paisa), currency: "PKR" };
}

export function moneyEquals(a: Money, b: Money): boolean {
  return a.currency === b.currency && toPaisa(a.amount) === toPaisa(b.amount);
}

/**
 * What an admin typed -> canonical amount string, or null when invalid.
 * "1,500" -> "1500.00", "1500.5" -> "1500.50", " 800 " -> "800.00". String-only, no floats.
 */
export function normalizeAmount(input: string): string | null {
  const cleaned = input.replace(/[,\s]/g, "").replace(/^0+(?=\d)/, "");
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  return `${whole}.${fraction.padEnd(2, "0")}`;
}

/** Amount string for an input box: "1500.00" -> "1500", "1500.50" -> "1500.50". */
export function amountForInput(amount: string): string {
  return amount.endsWith(".00") ? amount.slice(0, -3) : amount;
}

/** {"amount": "1500.00"} -> "PKR 1,500". Drops ".00", keeps real paisa. */
export function formatMoney(money: Money): string {
  const [whole, fraction = ""] = fromPaisa(toPaisa(money.amount)).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${money.currency} ${grouped}${fraction === "00" ? "" : `.${fraction}`}`;
}
