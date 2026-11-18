/**
 * KONTRAK DATA SHIFT: daftar hal yang bisa dilakukan terhadap data shift.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/shift-api-repository.ts
 * dan dirangkai di shift.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type { ShiftPayload, ShiftResource } from "./shift";

export interface ShiftRepository {
  /** Semua shift. */
  list(): Promise<ShiftResource[]>;
  /** Satu shift berdasarkan id. */
  get(id: string): Promise<ShiftResource>;
  /** Tambah shift baru. */
  create(payload: ShiftPayload): Promise<ApiResponse<ShiftResource>>;
  /** Ubah shift. */
  update(id: string, payload: ShiftPayload): Promise<ApiResponse<ShiftResource>>;
  /** Hapus shift. */
  remove(id: string): Promise<ApiResponse<null>>;
}
