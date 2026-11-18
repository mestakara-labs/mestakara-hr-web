/**
 * KONTRAK DATA SUB UNIT: daftar hal yang bisa dilakukan terhadap data sub unit.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/sub-unit-api-repository.ts
 * dan dirangkai di sub-unit.factory.ts.
 *
 *   Presentation ──► SubUnitRepository (di sini) ◄── sub-unit-api-repository
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError`
 */
import type { ApiResponse } from "@/types/api/response";

import type { SubUnitPayload, SubUnitResource } from "./sub-unit";

export interface SubUnitRepository {
  /** Semua sub unit. */
  list(): Promise<SubUnitResource[]>;
  /** Satu sub unit berdasarkan id. */
  get(id: string): Promise<SubUnitResource>;
  /** Tambah sub unit baru. */
  create(payload: SubUnitPayload): Promise<ApiResponse<SubUnitResource>>;
  /** Ubah sub unit. */
  update(id: string, payload: SubUnitPayload): Promise<ApiResponse<SubUnitResource>>;
  /** Hapus sub unit. */
  remove(id: string): Promise<ApiResponse<null>>;
}
