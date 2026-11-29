/**
 * KONTRAK DATA ABSEN MANUAL.
 *
 *   Presentation ──► ManualAttendanceRepository (di sini) ◄── manual-attendance-api-repository
 *
 * AMBIL data -> isi `data`; PERINTAH -> ApiResponse utuh; gagal -> melempar ApiError.
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  GroupPreview,
  ManualAttendanceContext,
  ManualAttendanceDetail,
  ManualAttendancePayload,
  ManualAttendanceResult,
} from "./manual-attendance";

export interface ManualAttendanceRepository {
  context(employeeId: string, date: string): Promise<ManualAttendanceContext>;
  groupPreview(workGroupId: string, date: string): Promise<GroupPreview>;
  /** Simpan (multipart). 201 bila ada yang dibuat, 200 bila semua dilewati. */
  create(payload: ManualAttendancePayload): Promise<ApiResponse<ManualAttendanceResult>>;
  get(id: string): Promise<ManualAttendanceDetail>;
  cancel(id: string, reason: string): Promise<ApiResponse<unknown>>;
}
