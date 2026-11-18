/**
 * DAFTAR BERHALAMAN dari server: `{ items, meta }` (pola /audit-logs).
 *
 *   { items: [...], meta: { current_page: 2, per_page: 25, total: 312, last_page: 13 } }
 */
export interface PageMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface PagedResult<T> {
  items: T[];
  meta: PageMeta;
}

/**
 * Isi daftar yang diminta dengan `per_page=all`: server boleh menjawab array biasa atau `{ items, meta }`.
 *   toItems([a, b]) -> [a, b];  toItems({ items: [a, b], meta }) -> [a, b]
 */
export function toItems<T>(data: T[] | PagedResult<T>): T[] {
  return Array.isArray(data) ? data : data.items;
}
