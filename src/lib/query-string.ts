/**
 * ALAMAT + QUERY yang boleh berisi DAFTAR (dikirim sebagai `key[]=a&key[]=b`, seperti yang dibaca Laravel).
 *
 *   withListQuery("/api/attendance-records", { date_from: "2026-11-01", flags: ["offline", "manual"], search: "" })
 *     -> "/api/attendance-records?date_from=2026-11-01&flags%5B%5D=offline&flags%5B%5D=manual"
 *
 * Nilai kosong ("" / null / undefined / daftar kosong) tidak dikirim. Untuk query tanpa daftar, `withQuery` di http-client cukup.
 */
export type ListQueryParams = Record<string, string | number | boolean | null | undefined | readonly string[]>;

export function withListQuery(path: string, params: ListQueryParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) if (item !== "") query.append(`${key}[]`, item);
    } else if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
