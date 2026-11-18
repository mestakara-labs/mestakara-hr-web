/**
 * KONTRAK DATA OBJEK PENEMPATAN: daftar hal yang bisa dilakukan terhadap data objek penempatan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/placement-object-api-repository.ts
 * dan dirangkai di objek-penempatan.factory.ts.
 *
 *   Presentation ──► PlacementObjectRepository (di sini) ◄── placement-object-api-repository
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove)   -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError`
 */
import type { ApiResponse } from "@/types/api/response";

import type { PlacementObjectPayload, PlacementObjectResource } from "./placement-object";

export interface PlacementObjectRepository {
  /** Semua objek penempatan. */
  list(): Promise<PlacementObjectResource[]>;
  /** Satu objek penempatan berdasarkan id. */
  get(id: string): Promise<PlacementObjectResource>;
  /** Tambah objek penempatan baru. */
  create(payload: PlacementObjectPayload): Promise<ApiResponse<PlacementObjectResource>>;
  /** Ubah objek penempatan. */
  update(id: string, payload: PlacementObjectPayload): Promise<ApiResponse<PlacementObjectResource>>;
  /** Hapus objek penempatan. */
  remove(id: string): Promise<ApiResponse<null>>;
}
