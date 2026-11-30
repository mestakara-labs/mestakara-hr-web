/**
 * Membaca galat khusus Konversi Finger Print dari ApiError.
 *
 * Server mengirim kode di samping pesan, mis.
 *   { success: false, message: "...", errors: { file: ["..."] }, code: "period_mismatch", file_period: "2026-09" }
 * Kode tidak dikenal / galat lain -> code null (cukup tampilkan pesannya).
 */
import { ApiError } from "@/lib/http-client";

import type { ConversionErrorCode } from "../domain/fingerprint-conversion";

export interface ConversionError {
  code: ConversionErrorCode | null;
  message: string;
  /** Hanya untuk period_mismatch: periode di file, "YYYY-MM" */
  filePeriod: string | null;
}

const KNOWN_CODES: ConversionErrorCode[] = ["file_not_recognized", "period_mismatch", "period_locked", "invalid_replace"];

export function conversionErrorOf(error: unknown): ConversionError {
  if (!(error instanceof ApiError)) {
    return { code: null, message: "Terjadi kesalahan. Silakan coba lagi.", filePeriod: null };
  }

  const code = error.body?.code;
  const filePeriod = error.body?.file_period;
  return {
    code: KNOWN_CODES.includes(code as ConversionErrorCode) ? (code as ConversionErrorCode) : null,
    // Galat unggah ada di errors.file; galat status konversi (apply / cancel-apply) di errors.conversion.
    message: error.errors?.file?.[0] ?? error.errors?.conversion?.[0] ?? error.message,
    filePeriod: typeof filePeriod === "string" ? filePeriod : null,
  };
}

/** Pesan galat biasa (untuk toast). */
export function errorMessageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
}
