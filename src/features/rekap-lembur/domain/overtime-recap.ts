/**
 * REKAP LEMBUR (desain v2 Bagian I, kontrak backend Bagian D + Tambahan D): HANYA lembur yang sudah disetujui
 * (termasuk yang disesuaikan) per periode, dirangkum per karyawan. Menunggu & ditolak tidak dihitung.
 * Angka ini menjadi komponen lembur di Daftar Upah.
 */
import type { OvertimeCalculation, OvertimeTimeRange } from "@/features/approval-lembur";
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import type { PagedResult } from "@/types/api/paged";

/** included = sudah jadi baris lembur Daftar Upah · not_included = belum (draf) · locked = periode upah dikunci */
export type RecapPayrollStatus = "included" | "not_included" | "locked";

export interface OvertimeRecapItem {
  employee: EmployeeIdentity;
  overtime_count: number;
  overtime_dates: string[];
  requested_minutes: number;
  approved_minutes: number;
  /** disetujui − diajukan (negatif = dipotong saat penyesuaian) */
  difference_minutes: number;
  hourly_rate: number | null;
  total_cost: number | null;
  payroll_status: RecapPayrollStatus;
  /** "YYYY-MM" periode Daftar Upah (Tambahan D); null = belum dikirim backend */
  payroll_period: string | null;
}

export interface OvertimeRecapTotals {
  overtime_count: number;
  requested_minutes: number;
  approved_minutes: number;
  total_cost: number | null;
}

export interface OvertimeRecapPage extends PagedResult<OvertimeRecapItem> {
  meta: PagedResult<OvertimeRecapItem>["meta"] & { totals?: OvertimeRecapTotals };
}

/** Filter halaman: periode, subunit, status karyawan, bidang (berlaku untuk ringkasan & tabel). */
export interface OvertimeRecapFilter {
  date_from: string;
  date_to: string;
  sub_unit_id: string;
  employment_status: string;
  division_id: string;
}

export interface OvertimeRecapQuery extends OvertimeRecapFilter {
  search: string;
  /** Saringan judul kolom (nama parameter `*[]` di server) */
  employment_statuses: string[];
  position_title: string[];
  division_name: string[];
  sub_unit_ids: string[];
  placement_object_name: string[];
  work_group_name: string[];
  payroll_status: string[];
  /** employee | total_cost | approved_minutes | overtime_count, "-" = turun; bawaan "-total_cost" */
  sort: string;
  page: number;
  per_page: number;
}

export interface RecapCostGroup {
  id?: string | null;
  name: string | null;
  cost: number | null;
  minutes: number;
  count?: number;
}

export interface OvertimeRecapSummary {
  total_minutes: number;
  total_cost: number | null;
  employees_count: number;
  previous_period: {
    date_from?: string;
    date_to?: string;
    total_minutes: number;
    total_cost: number | null;
    /** persen; null bila periode sebelumnya 0 */
    change_rate: number | null;
    employees_count?: number;
    overtime_count?: number;
  };
  cost_by_sub_unit: RecapCostGroup[];
  cost_by_week: { week_start: string; week_end: string; cost: number | null; minutes: number }[];
  /** Tambahan D (boleh belum ada) */
  requested_minutes?: number;
  overtime_count?: number;
  cost_by_employment_status?: RecapCostGroup[];
  employees?: { active_total: number; once: number; twice: number; three_plus: number; longest_minutes: number };
}

/** Satu lembur disetujui di layar Rincian Karyawan. */
export interface RecapEmployeeItem {
  id: string;
  date: string;
  requested: OvertimeTimeRange;
  approved: OvertimeTimeRange;
  calculation: OvertimeCalculation | null;
  cost: number | null;
  /** Superadmin yang memverifikasi */
  approved_by: { name: string } | null;
  approved_at: string | null;
  is_adjusted: boolean;
  /** Tambahan D (boleh belum ada) */
  shift?: { code: string; name: string; start: string | null; end: string | null } | null;
  clock_out_at?: string | null;
  supervisor?: { name: string } | null;
  /**
   * Tambahan N (boleh belum ada): asal baris lembur di Daftar Upah. "mobile" = lewat Approval Lembur;
   * selain itu lembur tanpa pengajuan (Unggah Lembur Excel, input manual, rekomendasi sistem DW).
   */
  source?: OvertimeRecapSource;
  overtime_type?: "reguler" | "dw";
}

export type OvertimeRecapSource = "mobile" | "import_excel" | "manual" | "rekomendasi_sistem";

export interface OvertimeRecapEmployee {
  employee: EmployeeIdentity & { supervisor_name?: string | null };
  items: RecapEmployeeItem[];
  /** Lembur yang masih menunggu (belum dihitung) */
  pending: { count: number; minutes: number };
  /** Tambahan D (boleh belum ada) */
  summary?: { overtime_count: number; requested_minutes: number; approved_minutes: number; total_cost: number | null; requested_count: number };
}

export type RecapExportFormat = "xlsx" | "pdf";
export type RecapExportLayout = "per_employee" | "per_date";

export interface RecapExportOptions {
  format: RecapExportFormat;
  layout: RecapExportLayout;
  include_summary: boolean;
}
