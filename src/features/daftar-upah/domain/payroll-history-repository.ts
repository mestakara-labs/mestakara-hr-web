/**
 * KONTRAK DATA RIWAYAT UPAH SATU KARYAWAN.
 *
 *   Presentation ──► PayrollHistoryRepository (di sini) ◄── payroll-history-api-repository
 *
 * Gagal -> melempar ApiError. `period()` mengembalikan null bila karyawan tidak ada di Daftar Upah periode itu (404).
 */
import type { PayrollHistory, PayrollPeriodDetail, PayrollTrend } from "./payroll-history";

export interface PayrollHistoryRepository {
  /** Per bulan "YYYY-MM" s.d. "YYYY-MM" (maks. 24 bulan), terbaru dulu. */
  history(employeeId: string, monthFrom: string, monthTo: string): Promise<PayrollHistory>;
  trend(employeeId: string, year: number): Promise<PayrollTrend>;
  period(employeeId: string, period: string): Promise<PayrollPeriodDetail | null>;
  /** Unduh Excel riwayat upah; hasilnya nama file yang tersimpan. */
  exportExcel(employeeId: string, monthFrom: string, monthTo: string, fallbackFileName: string): Promise<string>;
}
