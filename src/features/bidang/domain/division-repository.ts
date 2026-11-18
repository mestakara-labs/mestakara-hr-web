/**
 * KONTRAK DATA BIDANG: daftar hal yang bisa dilakukan terhadap data bidang.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/division-api-repository.ts
 * dan dirangkai di bidang.factory.ts.
 *
 *   Presentation ──► DivisionRepository (di sini) ◄── division-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 masih dipakai
 */
import type { ApiResponse } from "@/types/api/response";

import type { DivisionPayload, DivisionResource } from "./division";

export interface DivisionRepository {
  /** Semua bidang. */
  list(): Promise<DivisionResource[]>;
  /** Satu bidang berdasarkan id. */
  get(id: string): Promise<DivisionResource>;
  /** Tambah bidang baru. */
  create(payload: DivisionPayload): Promise<ApiResponse<DivisionResource>>;
  /** Ubah bidang. */
  update(id: string, payload: DivisionPayload): Promise<ApiResponse<DivisionResource>>;
  /** Hapus bidang. */
  remove(id: string): Promise<ApiResponse<null>>;
}
