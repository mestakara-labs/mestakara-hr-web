/**
 * KONTRAK DATA LAYANAN MANDIRI (ability layanan-mandiri.atur).
 *
 *   Presentation ──► repository di sini ◄── self-service-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  LeaveRecapRow,
  LeaveTypePayload,
  LeaveTypeResource,
  PayslipPreview,
  PayslipRow,
  PayslipSummary,
  SelfServiceSettings,
} from "./self-service";

export interface SelfServiceRepository {
  listLeaveTypes(): Promise<LeaveTypeResource[]>;
  createLeaveType(payload: LeaveTypePayload): Promise<ApiResponse<LeaveTypeResource>>;
  updateLeaveType(id: string, payload: LeaveTypePayload): Promise<ApiResponse<LeaveTypeResource>>;
  /** Hanya jenis yang belum pernah dipakai pengajuan. */
  removeLeaveType(id: string): Promise<ApiResponse<null>>;

  getSettings(): Promise<SelfServiceSettings>;
  updateSettings(settings: SelfServiceSettings): Promise<ApiResponse<SelfServiceSettings>>;

  /** Akumulasi izin & cuti satu tahun, per karyawan. */
  leaveRecap(year: number): Promise<LeaveRecapRow[]>;

  /** Slip upah yang terbit ke aplikasi untuk periode "YYYY-MM". */
  listPayslips(period: string): Promise<PayslipRow[]>;
  payslipSummary(period: string): Promise<PayslipSummary>;
  payslipPreview(period: string, employeeId: string): Promise<PayslipPreview>;
  /** Kirim ulang notifikasi ke karyawan yang belum membuka slip; `employeeIds` = hanya karyawan itu (ikon lonceng per baris). */
  notifyPayslips(period: string, employeeIds?: string[]): Promise<ApiResponse<{ notified: number }>>;
  /** Unduh PDF slip satu karyawan (web admin); hasilnya nama file yang tersimpan. */
  downloadPayslipPdf(period: string, employeeId: string, fallbackFileName: string): Promise<string>;
  /** Terbitkan slip manual (bila terbit otomatis dimatikan); periode harus sudah dikunci. */
  publishPayslips(period: string): Promise<ApiResponse<unknown>>;
}
