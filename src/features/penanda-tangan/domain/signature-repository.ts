/**
 * KONTRAK DATA PENANDA TANGAN: ambil & simpan susunan penanda tangan Daftar Upah & SPKL.
 *
 *   - Umum                       -> getGeneral / updateGeneral
 *   - per Kelompok / per Bidang  -> listOwners / getOwner / updateOwner, dibedakan dengan `kind`
 *                                   ("kelompok" | "bidang", lihat SIGNATURE_OWNERS di signature-rules.ts)
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/signature-api-repository.ts
 * dan dirangkai di penanda-tangan.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (get, list)  -> hasilnya isi `data` saja
 *   - PERINTAH (update..)     -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  GeneralSignaturePayload,
  GeneralSignatureSetting,
  OwnerSignaturePayload,
  OwnerSignatureSetting,
  OwnerSignatureSummary,
} from "./signature";
import type { SignatureOwnerKind } from "./signature-rules";

export interface SignatureRepository {
  /** Penanda tangan Umum (tempat, Daftar Upah, SPKL). */
  getGeneral(): Promise<GeneralSignatureSetting>;
  /** Simpan penanda tangan Umum. Isi `data` balasan tidak dipakai halaman. */
  updateGeneral(payload: GeneralSignaturePayload): Promise<ApiResponse<unknown>>;
  /** Semua kelompok / bidang beserta ringkasan susunan penanda tangannya. */
  listOwners(kind: SignatureOwnerKind): Promise<OwnerSignatureSummary[]>;
  /** Penanda tangan satu kelompok / bidang berdasarkan id. */
  getOwner(kind: SignatureOwnerKind, id: string): Promise<OwnerSignatureSetting>;
  /** Simpan penanda tangan satu kelompok / bidang (null = pakai Umum). Isi `data` balasan tidak dipakai halaman. */
  updateOwner(kind: SignatureOwnerKind, id: string, payload: OwnerSignaturePayload): Promise<ApiResponse<unknown>>;
}
