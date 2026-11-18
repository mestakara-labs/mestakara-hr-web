/**
 * KONTRAK DATA COST CENTER: daftar hal yang bisa dilakukan terhadap data cost center.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/cost-center-api-repository.ts
 * dan dirangkai di cost-center.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 masih dipakai
 */
import type { ApiResponse } from "@/types/api/response";

import type { CostCenterPayload, CostCenterResource } from "./cost-center";

export interface CostCenterRepository {
  /** Semua cost center. */
  list(): Promise<CostCenterResource[]>;
  /** Satu cost center berdasarkan id. */
  get(id: string): Promise<CostCenterResource>;
  /** Tambah cost center baru. */
  create(payload: CostCenterPayload): Promise<ApiResponse<CostCenterResource>>;
  /** Ubah cost center. */
  update(id: string, payload: CostCenterPayload): Promise<ApiResponse<CostCenterResource>>;
  /** Hapus cost center (ditolak 409 kalau masih dipakai). */
  remove(id: string): Promise<ApiResponse<null>>;
}
