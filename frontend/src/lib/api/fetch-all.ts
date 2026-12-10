import type { Paginated } from "./types";

/**
 * Reads every page of a list endpoint. For views the API can't filter in one
 * request, such as "past" bookings, which cover several statuses.
 */
export async function fetchAll<T>(
  load: (page: { page: number; page_size: number }) => Promise<Paginated<T>>,
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const result = await load({ page, page_size: 100 });
    items.push(...result.items);
    if (result.items.length === 0 || items.length >= result.total) return items;
  }
}

/** One page of an already loaded list, in the API's list shape. Pure. */
export function pageOf<T>(all: T[], page: number, pageSize: number): Paginated<T> {
  const from = (page - 1) * pageSize;
  return { items: all.slice(from, from + pageSize), total: all.length, page, page_size: pageSize };
}
