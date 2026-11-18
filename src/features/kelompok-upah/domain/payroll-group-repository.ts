/**
 * KONTRAK DATA KELOMPOK UPAH: daftar hal yang bisa dilakukan terhadap data kelompok upah.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/payroll-group-api-repository.ts
 * dan dirangkai di kelompok-upah.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 masih dipakai
 */
import type { ApiResponse } from "@/types/api/response";

import type { PayrollGroupPayload, PayrollGroupResource } from "./payroll-group";

export interface PayrollGroupRepository {
  /** Semua kelompok upah. */
  list(): Promise<PayrollGroupResource[]>;
  /** Satu kelompok upah berdasarkan id. */
  get(id: string): Promise<PayrollGroupResource>;
  /** Tambah kelompok upah baru. */
  create(payload: PayrollGroupPayload): Promise<ApiResponse<PayrollGroupResource>>;
  /** Ubah kelompok upah. */
  update(id: string, payload: PayrollGroupPayload): Promise<ApiResponse<PayrollGroupResource>>;
  /** Hapus kelompok upah (ditolak 409 kalau masih dipakai). */
  remove(id: string): Promise<ApiResponse<null>>;
}
