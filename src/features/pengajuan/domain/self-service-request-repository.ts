/**
 * KONTRAK DATA VERIFIKASI PENGAJUAN (khusus Admin SDM, ability pengajuan.verifikasi).
 *
 *   Presentation ──► SelfServiceRequestRepository (di sini) ◄── self-service-request-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  RejectPayload,
  SelfServiceRequestDetail,
  SelfServiceRequestPage,
  SelfServiceRequestQuery,
  SelfServiceRequestSummary,
} from "./self-service-request";

export interface SelfServiceRequestRepository {
  list(query: SelfServiceRequestQuery): Promise<SelfServiceRequestPage>;
  summary(period: string): Promise<SelfServiceRequestSummary>;
  get(id: string): Promise<SelfServiceRequestDetail>;
  /** Verifikasi & setujui: server mengisi kehadiran / lembur dan memberi tahu karyawan. */
  verify(id: string, note: string): Promise<ApiResponse<SelfServiceRequestDetail>>;
  /** Verifikasi banyak sekaligus; jawaban per id. */
  verifyBulk(ids: string[]): Promise<ApiResponse<{ verified: string[]; failed: { id: string; message: string }[] }>>;
  reject(id: string, payload: RejectPayload): Promise<ApiResponse<SelfServiceRequestDetail>>;
}
