/**
 * KONTRAK DATA TARGET LEMBUR DW: ringkasan Target vs Upah Lembur DW per karyawan dalam satu periode.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/dw-overtime-target-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 */
import type { DwOvertimeTargetRow } from "./dw-overtime";

/** Saringan ringkasan target lembur DW. */
export interface DwOvertimeTargetQuery {
  /** "YYYY-MM" */
  period: string;
}

export interface DwOvertimeTargetRepository {
  /** Target vs upah lembur DW semua karyawan ber-DW di satu periode. */
  list(query: DwOvertimeTargetQuery): Promise<DwOvertimeTargetRow[]>;
}
