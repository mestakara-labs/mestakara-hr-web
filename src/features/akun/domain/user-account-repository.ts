/**
 * KONTRAK DATA AKUN LOGIN (Manajemen Akun, khusus Admin SDM).
 *
 *   Presentation ──► UserAccountRepository (di sini) ◄── user-account-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type { UserAccountPayload, UserAccountResource } from "./user-account";

export interface UserAccountRepository {
  /** Semua akun. */
  list(): Promise<UserAccountResource[]>;
  /** Satu akun berdasarkan id. */
  get(id: string): Promise<UserAccountResource>;
  /** Buat akun baru. */
  create(payload: UserAccountPayload): Promise<ApiResponse<UserAccountResource>>;
  /** Ubah akun (kata sandi diisi = reset kata sandi). */
  update(id: string, payload: UserAccountPayload): Promise<ApiResponse<UserAccountResource>>;
  /** Aktifkan (true) atau nonaktifkan (false) akun. Akun nonaktif langsung keluar di semua perangkat. */
  setActive(id: string, active: boolean): Promise<ApiResponse<UserAccountResource>>;
  /** Hapus akun. */
  remove(id: string): Promise<ApiResponse<null>>;
}
