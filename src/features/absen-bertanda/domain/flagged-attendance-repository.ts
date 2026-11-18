/**
 * KONTRAK DATA ABSEN BERTANDA.
 *
 *   Presentation ──► FlaggedAttendanceRepository (di sini) ◄── flagged-attendance-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type { FlaggedAttendancePage, FlaggedAttendanceQuery, FlaggedAttendanceSummary } from "./flagged-attendance";

export interface FlaggedAttendanceRepository {
  /** Satu halaman absen bertanda sesuai saringan (dihalamankan server). */
  list(query: FlaggedAttendanceQuery): Promise<FlaggedAttendancePage>;
  summary(period: string): Promise<FlaggedAttendanceSummary>;
  /** Tandai sudah ditinjau (status -> Diterima) dengan catatan opsional. */
  review(ids: string[], note: string): Promise<ApiResponse<null>>;
  /** Arahkan Koreksi: status -> needs_correction (perlu Koreksi Manual di Unggah Absensi). */
  directCorrection(ids: string[], note: string): Promise<ApiResponse<null>>;
}
