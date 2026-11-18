/**
 * KONTRAK DATA BARIS LEMBUR (Lembur Reguler & Lembur DW): daftar, tambah manual, ubah, hapus.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/overtime-entry-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 */
import type { ApiResponse } from "@/types/api/response";

import type { OvertimeEntryChangePayload, OvertimeEntryCreatePayload, OvertimeEntryRow } from "./attendance";
import type { AttendanceTemplateQuery } from "./attendance-import-repository";

/** Saringan daftar lembur: periode, jenis lembur (lembur_reguler | lembur_dw), kategori karyawan. */
export type OvertimeEntryQuery = AttendanceTemplateQuery;

export interface OvertimeEntryRepository {
  /** Semua baris lembur satu jenis & satu kategori di satu periode. */
  list(query: OvertimeEntryQuery): Promise<OvertimeEntryRow[]>;
  /** Tambah satu baris lembur manual. `data.warnings` berisi peringatan (mis. lebih dari 4 jam sehari). */
  create(payload: OvertimeEntryCreatePayload): Promise<ApiResponse<OvertimeEntryRow>>;
  /** Ubah satu baris lembur; hasilnya bersumber "manual". `data.warnings` berisi peringatan. */
  update(id: string, payload: OvertimeEntryChangePayload): Promise<ApiResponse<OvertimeEntryRow>>;
  /** Hapus satu baris lembur. */
  remove(id: string): Promise<ApiResponse<null>>;
}
