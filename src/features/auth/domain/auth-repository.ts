/**
 * KONTRAK DATA SESI LOGIN: masuk, keluar, dan cek siapa yang sedang login.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/auth-api-repository.ts
 * dan dirangkai di auth.factory.ts.
 *
 *   Presentation ──► AuthRepository (di sini) ◄── auth-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (me)              -> hasilnya isi `data` saja
 *   - PERINTAH (login, logout)     -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 401 belum login / sandi salah
 *
 * Token sesi TIDAK pernah sampai ke browser: route handler menyimpannya di cookie HttpOnly.
 */
import type { ApiResponse } from "@/types/api/response";

import type { LoginPayload, UserResource } from "./user";

export interface AuthRepository {
  /** Masuk dengan NIK/email + kata sandi. `data` berisi user yang login. */
  login(payload: LoginPayload): Promise<ApiResponse<UserResource>>;
  /** Keluar: sesi di server dihapus, cookie dibuang. */
  logout(): Promise<ApiResponse<null>>;
  /** User yang sedang login (gagal 401 kalau belum login / sesi habis). */
  me(): Promise<UserResource>;
}
