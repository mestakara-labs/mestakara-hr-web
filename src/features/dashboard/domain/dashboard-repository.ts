/**
 * KONTRAK DATA DASBOR: semua kartu dasbor, satu kartu saja, dan pilihan filternya.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/dashboard-api-repository.ts
 * dan dirangkai di dashboard.factory.ts.
 *
 *   Presentation ──► DashboardRepository (di sini) ◄── dashboard-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data -> hasilnya isi `data` saja
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 *
 * Bentuk data dasbor ada di src/types/api/dashboard.ts (dipakai bersama Analitik & komponen dasbor).
 * Isian alamat (from, to, filters[..][], group_by) disusun pemanggil sebagai URLSearchParams,
 * karena filter bisa berisi beberapa nilai untuk satu kunci (filters[sub_unit][]=a&filters[sub_unit][]=b).
 */
import type { DashboardResource, DashboardWidget, FilterOptionsResource, MobileDashboardSummary } from "@/types/api/dashboard";

export interface DashboardRepository {
  /** Semua kartu dasbor dengan periode bawaan, tanpa filter. `query` berisi from & to. */
  get(query: URLSearchParams): Promise<DashboardResource>;
  /** Satu kartu saja (kunci mis. "payroll.trend") dengan periode, filter, dan "Lihat per" pilihan user. */
  getWidget(key: string, query: URLSearchParams): Promise<DashboardWidget>;
  /** Pilihan setiap dimensi filter (sub unit, bidang, segmen, ...). */
  getFilterOptions(): Promise<FilterOptionsResource>;
  /** Ringkasan Absensi Mobile & Kesejahteraan bulan berjalan. */
  getMobileSummary(): Promise<MobileDashboardSummary>;
}
