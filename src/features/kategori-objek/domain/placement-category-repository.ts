/**
 * KONTRAK DATA KATEGORI OBJEK: daftar hal yang bisa dilakukan terhadap data kategori objek penempatan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/placement-category-api-repository.ts
 * dan dirangkai di kategori-objek.factory.ts.
 *
 *   Presentation ──► PlacementCategoryRepository (di sini) ◄── placement-category-api-repository
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError`
 */
import type { ApiResponse } from "@/types/api/response";

import type { PlacementCategoryPayload, PlacementCategoryResource } from "./placement-category";

export interface PlacementCategoryRepository {
  /** Semua kategori objek. */
  list(): Promise<PlacementCategoryResource[]>;
  /** Satu kategori objek berdasarkan id. */
  get(id: string): Promise<PlacementCategoryResource>;
  /** Tambah kategori objek baru. */
  create(payload: PlacementCategoryPayload): Promise<ApiResponse<PlacementCategoryResource>>;
  /** Ubah kategori objek. */
  update(id: string, payload: PlacementCategoryPayload): Promise<ApiResponse<PlacementCategoryResource>>;
  /** Hapus kategori objek. */
  remove(id: string): Promise<ApiResponse<null>>;
}
