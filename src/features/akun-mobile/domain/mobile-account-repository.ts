/**
 * KONTRAK DATA AKUN & PERANGKAT (akun aplikasi mobile karyawan).
 *
 *   Presentation ──► MobileAccountRepository (di sini) ◄── mobile-account-api-repository
 *
 * AMBIL data -> isi `data`; PERINTAH -> ApiResponse utuh; gagal -> melempar ApiError.
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  BulkCreateResult,
  CreateMobileAccountPayload,
  DeviceActionResult,
  MobileAccountDetail,
  MobileAccountRow,
  MobileAccountSummary,
} from "./mobile-account";

export interface MobileAccountRepository {
  /** Semua karyawan beserta akunnya (Admin Sub Unit: karyawan sub unitnya). */
  list(): Promise<MobileAccountRow[]>;
  summary(): Promise<MobileAccountSummary>;
  /** Detail satu akun berdasarkan id akun (user). */
  get(userId: string): Promise<MobileAccountDetail>;
  /**
   * Unduh daftar Akun & Perangkat sebagai Excel (disusun backend). Hasilnya nama file yang tersimpan;
   * `fallbackFileName` dipakai bila backend tidak mengirim nama file.
   */
  exportExcel(fallbackFileName: string): Promise<string>;

  create(payload: CreateMobileAccountPayload): Promise<ApiResponse<MobileAccountRow>>;
  /** Buat akun untuk banyak karyawan sekaligus; kata sandi awal acak dibuat server. */
  createBulk(employeeIds: string[]): Promise<ApiResponse<BulkCreateResult>>;
  updateUsername(userId: string, username: string): Promise<ApiResponse<MobileAccountRow>>;
  /** Reset kata sandi: otomatis melepas ikatan HP dan mencabut semua token. */
  resetPassword(userId: string, password: string): Promise<ApiResponse<DeviceActionResult>>;
  /** `reasonText` wajib bila `reason` = "other". */
  unbindDevice(userId: string, reason: string, reasonText: string): Promise<ApiResponse<DeviceActionResult>>;
  revokeTokens(userId: string): Promise<ApiResponse<null>>;
  /** Aktifkan / nonaktifkan akun (endpoint akun yang sama dengan Manajemen Akun). */
  setActive(userId: string, active: boolean): Promise<ApiResponse<unknown>>;
}
