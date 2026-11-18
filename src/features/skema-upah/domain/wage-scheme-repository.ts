/**
 * KONTRAK DATA SKEMA UPAH: daftar karyawan + skema upahnya per periode, ubah skema (satu / banyak / lewat Excel),
 * dan riwayat skema satu karyawan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/wage-scheme-api-repository.ts
 * dan dirangkai di skema-upah.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, listHistory, previewImport) -> hasilnya isi `data` saja
 *   - PERINTAH (create.., bulkUpdate, importExcel)  -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - UNDUH file                                    -> hasilnya nama file yang disimpan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian / baris Excel ditolak
 *
 * Unggah Excel: FormData dibuat halaman (isian file bernama "file").
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  WageEmployeeResource,
  WageImportPreview,
  WageSchemeBulkPayload,
  WageSchemePayload,
  WageSchemeResource,
} from "./wage";

/** Saringan daftar skema upah & template Excel. */
export interface WageSchemeQuery {
  /** "YYYY-MM" */
  period: string;
}

export interface WageSchemeRepository {
  /** Semua karyawan beserta skema, rekening, dan cost center yang berlaku di periode itu. */
  list(query: WageSchemeQuery): Promise<WageEmployeeResource[]>;
  /** Ubah skema banyak karyawan sekaligus (hanya isian di `fields`). */
  bulkUpdate(payload: WageSchemeBulkPayload): Promise<ApiResponse<unknown>>;
  /** Periksa file Excel data upah (TIDAK menyimpan). */
  previewImport(form: FormData): Promise<WageImportPreview>;
  /** Simpan file Excel data upah; ditolak 422 kalau ada baris salah. */
  importExcel(form: FormData): Promise<ApiResponse<unknown>>;
  /** Unduh template Excel data upah (sudah terisi data periode itu). Hasilnya nama file yang disimpan. */
  downloadTemplate(query: WageSchemeQuery, fallbackFileName: string): Promise<string>;
  /** Riwayat skema upah satu karyawan. */
  listHistory(employeeId: string): Promise<WageSchemeResource[]>;
  /** Tambah catatan skema upah satu karyawan (skema lama tetap tersimpan di riwayat). */
  createForEmployee(employeeId: string, payload: WageSchemePayload): Promise<ApiResponse<unknown>>;
}
