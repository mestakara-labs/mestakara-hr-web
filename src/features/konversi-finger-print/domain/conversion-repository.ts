/**
 * KONTRAK DATA KONVERSI FINGER PRINT (riwayat, wizard 4 langkah, pengaturan aturan).
 *
 *   Presentation ──► ConversionRepository (di sini) ◄── conversion-api-repository
 *
 * Konvensi: AMBIL data -> isi `data` saja; PERINTAH -> ApiResponse utuh; unduhan -> nama file;
 * gagal -> ApiError (422 membawa `code`, mis. "period_mismatch", lihat conversionErrorOf di fingerprint-rules.ts).
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  ApplyResult,
  ConversionTargetCategory,
  CancelApplyResult,
  ConversionList,
  ConversionListQuery,
  ConversionSettings,
  ConversionSettingsPayload,
  ConversionUploadPayload,
  EmployeeSuggestion,
  FingerprintConversion,
  MatchList,
  PreviewQuery,
  PreviewResult,
} from "./fingerprint-conversion";

export interface ConversionRepository {
  /** Riwayat konversi + kartu ringkasan per periode. */
  list(query: ConversionListQuery): Promise<ConversionList>;
  /** Detail satu konversi (termasuk pratinjau isi file & hasil penerapan). */
  get(id: string): Promise<FingerprintConversion>;
  /** Langkah 1: unggah & baca file -> draf konversi baru. */
  upload(payload: ConversionUploadPayload): Promise<ApiResponse<FingerprintConversion>>;
  /** Langkah 2: hasil pencocokan semua ID mesin. */
  matches(id: string): Promise<MatchList>;
  /** Saran karyawan untuk satu ID mesin (nama mirip + pencarian). */
  suggestions(id: string, machineId: string, search: string): Promise<EmployeeSuggestion[]>;
  /** Langkah 3: Daftar Hadir hasil konversi per karyawan × tanggal (per halaman). */
  preview(id: string, query: PreviewQuery): Promise<PreviewResult>;
  /** Langkah 4: terapkan ke Daftar Hadir. */
  apply(id: string): Promise<ApiResponse<ApplyResult>>;
  /** Batalkan penerapan: Daftar Hadir dipulihkan, konversi kembali menjadi draf. */
  cancelApply(id: string): Promise<ApiResponse<CancelApplyResult>>;
  /**
   * Unduh hasil konversi dalam template Daftar Hadir (Excel), satu file per kategori.
   * `employeeCategory` wajib untuk konversi "Semua karyawan" (lihat exportTargetsOf).
   */
  downloadResult(id: string, fallbackFileName: string, employeeCategory?: ConversionTargetCategory | null): Promise<string>;
  /** Unduh file asli yang diunggah. */
  downloadOriginal(id: string, fallbackFileName: string): Promise<string>;
  /** Unduh contoh file ekspor mesin yang bisa dibaca sistem. */
  downloadSample(): Promise<string>;
  /** Pengaturan aturan konversi yang berlaku sekarang. */
  getSettings(): Promise<ConversionSettings>;
  /** Ubah pengaturan aturan konversi (berlaku untuk konversi berikutnya & pratinjau). */
  updateSettings(payload: ConversionSettingsPayload): Promise<ApiResponse<ConversionSettings>>;
}
