/**
 * KONTRAK DATA POLA KERJA: daftar hal yang bisa dilakukan terhadap data pola kerja.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/work-pattern-api-repository.ts
 * dan dirangkai di pola-kerja.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type { WorkPatternPayload, WorkPatternResource } from "./work-pattern";

export interface WorkPatternRepository {
  /** Semua pola kerja. */
  list(): Promise<WorkPatternResource[]>;
  /** Satu pola kerja berdasarkan id. */
  get(id: string): Promise<WorkPatternResource>;
  /** Tambah pola kerja baru. */
  create(payload: WorkPatternPayload): Promise<ApiResponse<WorkPatternResource>>;
  /** Ubah pola kerja. */
  update(id: string, payload: WorkPatternPayload): Promise<ApiResponse<WorkPatternResource>>;
  /** Hapus pola kerja. */
  remove(id: string): Promise<ApiResponse<null>>;
}
