/**
 * RIWAYAT UPAH SATU KARYAWAN (desain v2 "Daftar Upah – Detail Upah Karyawan", juga tab Histori Upah di Data Karyawan).
 * Kontrak: docs/prompt-backend-desain-v2.md Bagian F + Tambahan F2. Angka rupiah null tanpa upah.kelola.
 *
 *   GET /employees/{id}/payroll-history?month_from=&month_to=   kartu karyawan + ringkasan + per bulan (terbaru dulu)
 *   GET /employees/{id}/payroll-history/trend?year=             upah bersih per bulan (bulan berjalan = estimasi)
 *   GET /employees/{id}/payroll-history/{period}                rincian satu periode (404 = tidak ada di Daftar Upah)
 *   GET /employees/{id}/payroll-history/export                  Excel
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

export type PayrollHistoryStatus = "draft" | "locked";

export interface PayslipReceipt {
  status: string;
  published_at: string | null;
  opened_at: string | null;
  downloaded_at: string | null;
}

export interface PayrollHistoryEmployee extends EmployeeIdentity {
  wage_type: string | null;
  payroll_group_name: string | null;
  cost_center_name: string | null;
  bank: { name: string | null; account_masked: string | null; account_holder?: string | null };
  /** Tambahan F2 (boleh belum ada) */
  base_salary?: number | null;
  daily_rate?: number | null;
  work_days?: number | null;
  cost_center_code?: string | null;
}

export interface PayrollHistoryItem {
  /** "YYYY-MM" */
  period: string;
  /** HKE */
  work_days: number;
  /** K (hari hadir) */
  present_days: number;
  gross_pay: number | null;
  overtime_pay: number | null;
  deductions: number | null;
  net_pay: number | null;
  status: PayrollHistoryStatus;
  payslip: PayslipReceipt | null;
  /** Tambahan F2 (boleh belum ada) */
  base_pay?: number | null;
  overtime_minutes?: number;
  allowance?: number | null;
  meal_allowance?: number | null;
}

export interface PayrollHistory {
  employee: PayrollHistoryEmployee;
  summary: {
    months: number;
    total_net_pay: number | null;
    average_net_pay: number | null;
    total_overtime_pay: number | null;
    total_deductions: number | null;
    /** Tambahan F2 */
    total_overtime_minutes?: number;
    total_present_days?: number;
  };
  /** Terbaru dulu */
  items: PayrollHistoryItem[];
}

export interface PayrollTrend {
  year: number;
  months: { period: string; net_pay: number | null; is_estimate: boolean }[];
}

export interface PayrollLine {
  label: string;
  amount: number | null;
  /** Mis. "24 hari × Rp95.000", "3 jam" (Tambahan F2) */
  note?: string | null;
}

export interface PayrollPeriodDetail {
  period: string;
  status: PayrollHistoryStatus;
  wage_info: {
    wage_type: string | null;
    base_salary: number | null;
    daily_rate: number | null;
    work_days: number;
    present_days: number;
    active_days?: number;
    calendar_days?: number;
  };
  earnings: PayrollLine[];
  gross_pay: number | null;
  deductions: PayrollLine[];
  total_deductions: number | null;
  net_pay: number | null;
  warnings: string[];
  payslip: PayslipReceipt | null;
  /** Tambahan F2 (boleh belum ada) */
  locked_at?: string | null;
  payroll_group_name?: string | null;
  cost_center_code?: string | null;
  bank?: { name: string | null; account_masked: string | null; account_holder: string | null } | null;
}
