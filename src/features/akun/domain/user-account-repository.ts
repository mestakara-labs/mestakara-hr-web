/**
 * KONTRAK DATA AKUN LOGIN (Manajemen Role, khusus Superadmin).
 *
 *   Presentation ──► UserAccountRepository (di sini) ◄── user-account-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  AccountEmployeeOption,
  CreateUserAccountPayload,
  UpdateUserAccountPayload,
  UserAccountResource,
} from "./user-account";

export interface UserAccountRepository {
  /** Semua akun. */
  list(): Promise<UserAccountResource[]>;
  /** Satu akun berdasarkan id. */
  get(id: string): Promise<UserAccountResource>;
  /** Buat akun baru (Admin Sub Unit sekaligus daftar karyawan yang dikelola). */
  create(payload: CreateUserAccountPayload): Promise<ApiResponse<UserAccountResource>>;
  /** Ubah peran / subunit akun. */
  update(id: string, payload: UpdateUserAccountPayload): Promise<ApiResponse<UserAccountResource>>;
  /** Aktifkan (true) atau nonaktifkan (false) akun. Akun nonaktif langsung keluar di semua perangkat. */
  setActive(id: string, active: boolean): Promise<ApiResponse<UserAccountResource>>;
  /** Hapus akun (data karyawannya tetap tersimpan). */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Semua karyawan aktif yang bisa dipilih (pilihan Karyawan & tabel Karyawan yang Dikelola). */
  listEmployeeOptions(): Promise<AccountEmployeeOption[]>;
  /** Id karyawan yang dikelola akun Admin Sub Unit ini. */
  getManagedEmployeeIds(id: string): Promise<string[]>;
  /** Ganti seluruh daftar karyawan yang dikelola (minimal 1). */
  setManagedEmployeeIds(id: string, employeeIds: string[]): Promise<ApiResponse<UserAccountResource>>;
}
