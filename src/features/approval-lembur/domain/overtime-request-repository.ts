/**
 * KONTRAK DATA APPROVAL LEMBUR (lembur.approval; penyesuaian jam butuh lembur.sesuaikan).
 *
 *   Presentation ──► OvertimeRequestRepository (di sini) ◄── overtime-request-api-repository
 */
import type {
  ApproveBulkResult,
  ApprovePayload,
  OvertimeCalculateResult,
  OvertimeDetail,
  OvertimeFilter,
  OvertimePage,
  OvertimeQuery,
  OvertimeSummary,
  RejectBulkResult,
  RejectOvertimePayload,
} from "./overtime-request";

export interface OvertimeRequestRepository {
  list(query: OvertimeQuery): Promise<OvertimePage>;
  summary(filter: OvertimeFilter): Promise<OvertimeSummary>;
  get(id: string): Promise<OvertimeDetail>;
  /** Hitung biaya untuk jam baru tanpa menyimpan (form Sesuaikan); 422 bila melewati absen pulang / mulai ≥ selesai. */
  calculate(id: string, start: string, end: string): Promise<OvertimeCalculateResult>;
  /** Setujui apa adanya (payload kosong) atau dengan jam disesuaikan (alasan wajib). */
  approve(id: string, payload: ApprovePayload): Promise<OvertimeDetail>;
  reject(id: string, payload: RejectOvertimePayload): Promise<OvertimeDetail>;
  approveBulk(ids: string[]): Promise<ApproveBulkResult>;
  rejectBulk(ids: string[], payload: RejectOvertimePayload): Promise<RejectBulkResult>;
  /** Unduh Excel sesuai query tabel; hasilnya nama file yang tersimpan. */
  exportExcel(query: OvertimeQuery, fallbackFileName: string): Promise<string>;
}
