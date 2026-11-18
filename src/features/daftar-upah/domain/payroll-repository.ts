/**
 * KONTRAK DATA DAFTAR UPAH: ambil Daftar Upah satu periode, ubah potongan, kunci / buka periode, unduh file.
 * Angka upahnya dihitung backend; di sini hanya mengambil & mengirim.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/payroll-api-repository.ts
 * dan dirangkai di daftar-upah.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (get, preview..)          -> hasilnya isi `data` saja
 *   - PERINTAH (lock, unlock, update..)    -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - UNDUH file                           -> hasilnya nama file yang disimpan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 423 periode dikunci
 */
import type { ApiResponse } from "@/types/api/response";

import type { CopyDeductionsResult, PayrollDeductionPayload, PayrollGroupBy, PayrollResource } from "./payroll";

/** Saringan GET /api/payroll. */
export interface PayrollQuery {
  /** "YYYY-MM" */
  period: string;
  group_by: PayrollGroupBy;
}

export interface PayrollRepository {
  /** Daftar Upah satu periode, dikelompokkan per kelompok upah atau per bidang. */
  get(query: PayrollQuery): Promise<PayrollResource>;
  /** Ubah potongan satu / beberapa karyawan (isian yang tidak dikirim tidak diubah). */
  updateDeductions(payload: PayrollDeductionPayload): Promise<ApiResponse<unknown>>;
  /** Pratinjau salin potongan bulan lalu ke `period` (TIDAK menyimpan). */
  previewCopyDeductions(period: string): Promise<CopyDeductionsResult>;
  /** Salin potongan bulan lalu ke `period` (menyimpan). */
  copyDeductions(period: string): Promise<ApiResponse<CopyDeductionsResult>>;
  /** Kunci periode (angka & penanda tangan dipotret). */
  lock(period: string): Promise<ApiResponse<unknown>>;
  /** Buka kunci periode; alasan wajib. */
  unlock(period: string, reason: string): Promise<ApiResponse<unknown>>;
  /**
   * Unduh file Daftar Upah / SPKL. `query` dibuat halaman (period, group_by, employee_category, document,
   * format, sign_date, show_draft, dan bila perlu group_keys / employee_ids) dan dikirim apa adanya.
   * Hasilnya nama file yang disimpan.
   */
  exportFile(query: URLSearchParams, fallbackFileName: string): Promise<string>;
}
