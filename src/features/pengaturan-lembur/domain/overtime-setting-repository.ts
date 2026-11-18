/**
 * KONTRAK DATA PENGATURAN LEMBUR: ambil & simpan Pengaturan Lembur (hanya satu, berlaku untuk semua).
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/overtime-setting-api-repository.ts
 * dan dirangkai di pengaturan-lembur.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (get)      -> hasilnya isi `data` saja
 *   - PERINTAH (update)     -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak
 */
import type { ApiResponse } from "@/types/api/response";

import type { OvertimeSettingResource, OvertimeSettingValues } from "./overtime-setting";

export interface OvertimeSettingRepository {
  /** Pengaturan Lembur yang berlaku sekarang. */
  get(): Promise<OvertimeSettingResource>;
  /** Simpan Pengaturan Lembur. Isi `data` balasan tidak dipakai halaman. */
  update(payload: OvertimeSettingValues): Promise<ApiResponse<unknown>>;
}
