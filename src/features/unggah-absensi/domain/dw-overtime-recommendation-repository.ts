/**
 * KONTRAK DATA REKOMENDASI LEMBUR DW: hitung rekomendasi (pratinjau, TIDAK menyimpan) lalu simpan persis hasilnya.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/dw-overtime-recommendation-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 */
import type { ApiResponse } from "@/types/api/response";

import type { DwRecommendationPreview, DwRecommendationSavePayload, DwRecommendationSaveResult } from "./dw-overtime";

/** Isian POST /api/dw-overtime-recommendations/preview. employee_ids kosong = semua karyawan ber-DW. */
export interface DwRecommendationPreviewPayload {
  /** "YYYY-MM" */
  period: string;
  employee_ids: string[];
}

export interface DwOvertimeRecommendationRepository {
  /** Hitung rekomendasi lembur DW (TIDAK menyimpan). Setiap panggilan bisa memberi sebaran acak baru. */
  preview(payload: DwRecommendationPreviewPayload): Promise<DwRecommendationPreview>;
  /** Simpan rekomendasi (menggantikan baris Excel & rekomendasi lama karyawan itu). */
  create(payload: DwRecommendationSavePayload): Promise<ApiResponse<DwRecommendationSaveResult>>;
}
