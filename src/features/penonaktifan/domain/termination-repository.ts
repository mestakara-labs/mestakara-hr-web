/**
 * KONTRAK DATA PENONAKTIFAN: daftar hal yang bisa dilakukan terhadap usulan penonaktifan karyawan.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/termination-api-repository.ts
 * dan dirangkai di penonaktifan.factory.ts.
 *
 *   Presentation ──► TerminationRepository (di sini) ◄── termination-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get, preview)             -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove, cancel..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - alamat file (fileUrl)                       -> hanya teks alamat untuk link, bukan panggilan HTTP
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 status tidak cocok
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  TerminationFileParams,
  TerminationPreviewPayload,
  TerminationPreviewResource,
  TerminationResource,
} from "./employee-termination";

export interface TerminationRepository {
  /** Semua usulan penonaktifan. */
  list(): Promise<TerminationResource[]>;
  /** Satu usulan penonaktifan berdasarkan id. */
  get(id: string): Promise<TerminationResource>;
  /** Simpan usulan baru. Isinya FormData dari wizard (ada file). */
  create(form: FormData): Promise<ApiResponse<TerminationResource>>;
  /** Ubah usulan. Isinya FormData dari wizard (ada file). */
  update(id: string, form: FormData): Promise<ApiResponse<TerminationResource>>;
  /** Hapus usulan berstatus Draf. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Batalkan usulan dengan alasan. */
  cancel(id: string, reason: string): Promise<ApiResponse<TerminationResource>>;
  /** Simpan dokumen dasar (kolektif, atau per orang lewat `item_id` di FormData). */
  uploadDocument(id: string, form: FormData): Promise<ApiResponse<TerminationResource>>;
  /** Pratinjau dampak (jabatan, bawahan, regu) untuk isian yang BELUM disimpan. */
  preview(payload: TerminationPreviewPayload): Promise<TerminationPreviewResource>;
  /** Alamat file dokumen dasar untuk link, mis. fileUrl("pnk-1", { item: "item-1" }). Tanpa item = dokumen kolektif. */
  fileUrl(id: string, params?: TerminationFileParams): string;
}
