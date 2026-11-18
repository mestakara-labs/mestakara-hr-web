/**
 * KONTRAK DATA PENAMBAHAN: daftar hal yang bisa dilakukan terhadap usulan penambahan karyawan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/activation-api-repository.ts
 * dan dirangkai di penambahan.factory.ts.
 *
 *   Presentation ──► ActivationRepository (di sini) ◄── activation-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get)                      -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove, cancel..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - alamat file (fileUrl)                       -> hanya teks alamat untuk link, bukan panggilan HTTP
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 status tidak cocok
 */
import type { ApiResponse } from "@/types/api/response";

import type { ActivationFileParams, ActivationResource } from "./employee-activation";

export interface ActivationRepository {
  /** Semua usulan penambahan. */
  list(): Promise<ActivationResource[]>;
  /** Satu usulan penambahan berdasarkan id. */
  get(id: string): Promise<ActivationResource>;
  /** Simpan usulan baru. Isinya FormData dari wizard (ada file). */
  create(form: FormData): Promise<ApiResponse<ActivationResource>>;
  /** Ubah usulan. Isinya FormData dari wizard (ada file). */
  update(id: string, form: FormData): Promise<ApiResponse<ActivationResource>>;
  /** Hapus usulan berstatus Draf. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Batalkan usulan dengan alasan. */
  cancel(id: string, reason: string): Promise<ApiResponse<ActivationResource>>;
  /** Simpan dokumen dasar (kolektif, atau per orang lewat `item_id` di FormData). */
  uploadDocument(id: string, form: FormData): Promise<ApiResponse<ActivationResource>>;
  /** Alamat file dokumen dasar untuk link, mis. fileUrl("pen-1", { item: "item-1" }). Tanpa item = dokumen kolektif. */
  fileUrl(id: string, params?: ActivationFileParams): string;
}
