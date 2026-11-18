/**
 * KONTRAK DATA SEL JADWAL: satu baris jadwal (satu karyawan pada satu tanggal)
 * dan riwayat perubahannya.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/schedule-api-repository.ts
 * dan dirangkai di jadwal.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (listChanges) -> hasilnya isi `data` saja
 *   - PERINTAH (update)        -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type { ScheduleChangeResource, ScheduleEntryResource, UpdateSchedulePayload } from "./schedule";

export interface ScheduleRepository {
  /** Ubah shift satu sel jadwal (shift_id "" = libur). */
  update(id: string, payload: UpdateSchedulePayload): Promise<ApiResponse<ScheduleEntryResource>>;
  /** Riwayat perubahan satu sel jadwal. */
  listChanges(id: string): Promise<ScheduleChangeResource[]>;
}
