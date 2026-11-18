/**
 * KONTRAK DATA MUTASI: daftar hal yang bisa dilakukan terhadap usulan mutasi.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/transfer-api-repository.ts
 * dan dirangkai di mutasi.factory.ts.
 *
 *   Presentation ──► TransferRepository (di sini) ◄── transfer-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get, preview)            -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove, cancel..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - alamat file (documentUrl)                  -> hanya teks alamat untuk link, bukan panggilan HTTP
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 status tidak cocok
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  TransferDocumentParams,
  TransferPreviewPayload,
  TransferPreviewResource,
  TransferResource,
} from "./transfer";

export interface TransferRepository {
  /** Semua usulan mutasi. */
  list(): Promise<TransferResource[]>;
  /** Satu usulan mutasi berdasarkan id. */
  get(id: string): Promise<TransferResource>;
  /** Simpan usulan baru. Isinya FormData dari wizard (ada file). */
  create(form: FormData): Promise<ApiResponse<TransferResource>>;
  /** Ubah usulan. Isinya FormData dari wizard (ada file). */
  update(id: string, form: FormData): Promise<ApiResponse<TransferResource>>;
  /** Hapus usulan berstatus Draf. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Batalkan usulan dengan alasan. */
  cancel(id: string, reason: string): Promise<ApiResponse<TransferResource>>;
  /** Unggah scan SK kolektif bertanda tangan (field `signed_file`); usulan langsung Berlaku. */
  activate(id: string, form: FormData): Promise<ApiResponse<TransferResource>>;
  /** Unggah scan petikan SK satu karyawan (field `excerpt_file`). */
  uploadExcerpt(id: string, itemId: string, form: FormData): Promise<ApiResponse<TransferResource>>;
  /** Simpan / ganti dokumen dasar mutasi. */
  uploadBasisDocument(id: string, form: FormData): Promise<ApiResponse<TransferResource>>;
  /** Perkiraan perubahan atasan untuk isian yang BELUM disimpan. */
  preview(payload: TransferPreviewPayload): Promise<TransferPreviewResource>;
  /** Alamat file dokumen usulan untuk link, mis. documentUrl("mutasi-1", { type: "sk", format: "pdf" }). */
  documentUrl(id: string, params: TransferDocumentParams): string;
}
