/**
 * KONTRAK DATA APPROVAL IZIN/CUTI (khusus Superadmin, ability pengajuan.verifikasi).
 *
 *   Presentation ──► SelfServiceRequestRepository (di sini) ◄── self-service-request-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  RejectPayload,
  SelfServiceRequestDetail,
  SelfServiceRequestFilter,
  SelfServiceRequestPage,
  SelfServiceRequestQuery,
  SelfServiceRequestSummary,
  VerifyBulkResult,
} from "./self-service-request";

export interface SelfServiceRequestRepository {
  list(query: SelfServiceRequestQuery): Promise<SelfServiceRequestPage>;
  summary(filter: SelfServiceRequestFilter): Promise<SelfServiceRequestSummary>;
  get(id: string): Promise<SelfServiceRequestDetail>;
  /** Verifikasi & setujui: server mengisi kehadiran dan memberi tahu karyawan. */
  verify(id: string, note: string): Promise<ApiResponse<SelfServiceRequestDetail>>;
  /** Verifikasi banyak sekaligus; hasil per id (sebagian boleh gagal). */
  verifyBulk(ids: string[], note: string): Promise<VerifyBulkResult>;
  reject(id: string, payload: RejectPayload): Promise<ApiResponse<SelfServiceRequestDetail>>;
  /** Unduh Excel sesuai query tabel; hasilnya nama file yang tersimpan. */
  exportExcel(query: SelfServiceRequestQuery, fallbackFileName: string): Promise<string>;
}
