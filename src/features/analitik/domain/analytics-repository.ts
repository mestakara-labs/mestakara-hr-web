/**
 * KONTRAK DATA ANALITIK SDM: mengambil hasil analitik dan mengekspornya ke Excel.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/analytics-api-repository.ts
 * dan dirangkai di analitik.factory.ts.
 *
 *   Presentation ──► AnalyticsRepository (di sini) ◄── analytics-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (get) -> hasilnya isi `data` saja
 *   - UNDUH file       -> hasilnya nama file yang disimpan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 *
 * `query` disusun pemanggil (toAnalyticsQuery di presentation/analytics-state.ts):
 * topic, metric, group_by, split_by, from, to, filters[..][], sort, limit.
 */
import type { AnalyticsResource } from "./analytics";

export interface AnalyticsRepository {
  /** Hasil analitik untuk pilihan di `query`. */
  get(query: URLSearchParams): Promise<AnalyticsResource>;
  /** Unduh hasil analitik (pilihan sama dengan `get`) sebagai Excel. Hasilnya nama file yang disimpan. */
  exportExcel(query: URLSearchParams, fallbackFileName: string): Promise<string>;
}
