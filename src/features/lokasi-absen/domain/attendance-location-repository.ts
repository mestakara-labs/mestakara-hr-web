/**
 * KONTRAK DATA LOKASI ABSEN.
 *
 *   Presentation ──► AttendanceLocationRepository (di sini) ◄── attendance-location-api-repository
 *
 * AMBIL data -> isi `data`; PERINTAH -> ApiResponse utuh; gagal -> melempar ApiError.
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  AttendanceLocationPayload,
  AttendanceLocationResource,
  AttendanceLocationSummary,
} from "./attendance-location";

export interface AttendanceLocationRepository {
  /** Semua lokasi (aktif & nonaktif). */
  list(): Promise<AttendanceLocationResource[]>;
  get(id: string): Promise<AttendanceLocationResource>;
  summary(): Promise<AttendanceLocationSummary>;
  create(payload: AttendanceLocationPayload): Promise<ApiResponse<AttendanceLocationResource>>;
  update(id: string, payload: AttendanceLocationPayload): Promise<ApiResponse<AttendanceLocationResource>>;
  /** Hanya lokasi yang belum pernah dipakai absen; selain itu 422 (nonaktifkan saja). */
  remove(id: string): Promise<ApiResponse<null>>;
}
