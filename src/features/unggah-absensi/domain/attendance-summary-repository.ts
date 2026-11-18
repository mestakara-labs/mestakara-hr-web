/**
 * KONTRAK DATA REKAP DAFTAR HADIR: rekap per karyawan Casual / DW dalam satu periode.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/attendance-summary-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 */
import type { AttendanceSummaryRow } from "./attendance";
import type { AttendanceQuery } from "./attendance-import-repository";

export interface AttendanceSummaryRepository {
  /** Rekap daftar hadir semua karyawan satu kategori di satu periode. */
  list(query: AttendanceQuery): Promise<AttendanceSummaryRow[]>;
}
