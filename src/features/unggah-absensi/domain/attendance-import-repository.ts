/**
 * KONTRAK DATA UNGGAHAN ABSENSI (Excel Daftar Hadir / Lembur Reguler / Lembur DW):
 * status unggahan per periode, periksa & simpan file, unduh template.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/attendance-import-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 *   - UNDUH file -> hasilnya nama file yang disimpan
 *
 * Unggah Excel: FormData dibuat halaman (isian "file", "period", "type", "employee_category").
 */
import type { ApiResponse } from "@/types/api/response";

import type { AttendanceImportPreview, AttendanceImportStatus, AttendanceImportType, EmployeeCategory } from "./attendance";

/** Saringan umum absensi: satu periode, satu kategori karyawan (dipakai status unggahan & rekap daftar hadir). */
export interface AttendanceQuery {
  /** "YYYY-MM" */
  period: string;
  employee_category: EmployeeCategory;
}

/** Saringan template Excel: periode, jenis unggahan, kategori karyawan. */
export interface AttendanceTemplateQuery extends AttendanceQuery {
  type: AttendanceImportType;
}

export interface AttendanceImportRepository {
  /** Status ketiga bagian unggahan (Daftar Hadir, Lembur Reguler, Lembur DW) beserta riwayatnya. */
  getStatus(query: AttendanceQuery): Promise<AttendanceImportStatus>;
  /** Periksa file Excel absensi (TIDAK menyimpan). */
  previewImport(form: FormData): Promise<AttendanceImportPreview>;
  /** Simpan file Excel absensi; ditolak 422 kalau ada baris salah atau periode dikunci. */
  importExcel(form: FormData): Promise<ApiResponse<unknown>>;
  /** Unduh template Excel (sudah terisi data tersimpan). Hasilnya nama file yang disimpan. */
  downloadTemplate(query: AttendanceTemplateQuery, fallbackFileName: string): Promise<string>;
}
