/**
 * KONTRAK DATA JABATAN: daftar hal yang bisa dilakukan terhadap data jabatan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/position-api-repository.ts
 * dan dirangkai di jabatan.factory.ts.
 *
 *   Presentation ──► PositionRepository (di sini) ◄── position-api-repository
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError`
 */
import type { ApiResponse } from "@/types/api/response";

import type { PositionPayload, PositionResource } from "./position";

export interface PositionRepository {
  /** Semua jabatan. */
  list(): Promise<PositionResource[]>;
  /** Satu jabatan berdasarkan id. */
  get(id: string): Promise<PositionResource>;
  /** Tambah jabatan baru. */
  create(payload: PositionPayload): Promise<ApiResponse<PositionResource>>;
  /** Ubah jabatan. */
  update(id: string, payload: PositionPayload): Promise<ApiResponse<PositionResource>>;
  /** Hapus jabatan. */
  remove(id: string): Promise<ApiResponse<null>>;
}
