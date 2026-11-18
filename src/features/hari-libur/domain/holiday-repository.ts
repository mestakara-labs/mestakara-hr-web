/**
 * KONTRAK DATA HARI LIBUR: daftar hal yang bisa dilakukan terhadap data hari libur.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/holiday-api-repository.ts
 * dan dirangkai di hari-libur.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type { HolidayPayload, HolidayResource } from "./holiday";

export interface HolidayRepository {
  /** Semua hari libur. */
  list(): Promise<HolidayResource[]>;
  /** Satu hari libur berdasarkan id. */
  get(id: string): Promise<HolidayResource>;
  /** Tambah hari libur baru. */
  create(payload: HolidayPayload): Promise<ApiResponse<HolidayResource>>;
  /** Ubah hari libur. */
  update(id: string, payload: HolidayPayload): Promise<ApiResponse<HolidayResource>>;
  /** Hapus hari libur. */
  remove(id: string): Promise<ApiResponse<null>>;
}
