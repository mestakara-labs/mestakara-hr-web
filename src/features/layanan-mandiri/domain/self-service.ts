/**
 * PENGATURAN LAYANAN MANDIRI aplikasi mobile (tahap 2, PRD 4.11–4.13, 9.2).
 *
 * Keputusan pemilik 18 Nov 2026: karyawan Casual TIDAK punya saldo cuti (dibayar per hari kerja).
 * Mereka tetap boleh mengajukan izin & cuti; yang dicatat hanya akumulasinya (Rekap Izin & Cuti).
 */

// --- Jenis Izin & Cuti ------------------------------------------------------------

import type { EmployeeIdentity } from "@/types/api/employee-identity";

export type LeaveGroup = "permit" | "leave";
export type LeaveUnit = "day" | "workday" | "hour";
export type AttachmentRule = "none" | "optional" | "required" | "required_over_days";

export interface LeaveTypeResource {
  id: string;
  group: LeaveGroup;
  name: string;
  /** Kode kehadiran yang diisi server setelah disetujui, mis. "C", "S", "I", "K" */
  attendance_code: string;
  unit: LeaveUnit;
  attachment_rule: AttachmentRule;
  /** Untuk required_over_days: lampiran wajib bila lebih dari sekian hari */
  attachment_over_days: number | null;
  is_active: boolean;
  sort_order?: number;
  /** Jumlah pengajuan yang memakai jenis ini; > 0 = tidak bisa dihapus */
  requests_count: number;
}

export interface LeaveTypePayload {
  group: LeaveGroup;
  name: string;
  attendance_code: string;
  unit: LeaveUnit;
  attachment_rule: AttachmentRule;
  attachment_over_days: number | null;
  is_active: boolean;
}

// --- Aturan Pengajuan --------------------------------------------------------------

export interface SelfServiceSettings {
  /** Status kepegawaian yang boleh memakai layanan mandiri, mis. ["Karyawan Casual"] */
  eligible_employment_statuses: string[];
  leave_min_notice_days: number;
  attachment_max_mb: number;
  /** while_pending = boleh dibatalkan selama masih menunggu; never = tidak boleh */
  employee_cancel_rule: "while_pending" | "never";
  overtime_record_max_days_after: number;
  /** null = ikut Pengaturan Lembur */
  overtime_min_start_after_shift_minutes: number | null;
  supervisor_reminder_days: number;
  payslip_auto_publish: boolean;
  payslip_offline_allowed: boolean;
}

// --- Rekap Izin & Cuti ---------------------------------------------------------------

export interface LeaveRecapRow {
  employee: { id: string; name: string; employment_status: string; work_group_name: string | null };
  totals: { leave_days: number; permit_days: number; permit_hours: number };
  by_type: { leave_type_id: string; name: string; days: number; hours: number | null }[];
  pending_days: number;
}

// --- Slip Upah di Aplikasi -----------------------------------------------------------

export type PayslipStatus = "published" | "opened" | "downloaded" | "no_account";

export interface PayslipRow {
  /** Identitas seragam desain v2 (Bagian A); bentuk lama ditambal di repository */
  employee: EmployeeIdentity;
  /** null kalau akun tidak punya akses angka upah */
  net_pay: number | null;
  bank: { name: string; account_masked: string } | null;
  status: PayslipStatus;
  opened_at: string | null;
  /** Bagian I (boleh belum dikirim backend) */
  payroll_group_name?: string | null;
  published_at?: string | null;
  downloaded_at?: string | null;
}

export interface PayslipSummary {
  /** Periode Daftar Upah sudah dikunci */
  locked?: boolean;
  published: number;
  /** Waktu periode dikunci (slip terbit); null = periode belum dikunci, slip belum terbit */
  locked_at: string | null;
  opened: number;
  downloaded: number;
  no_account: number;
}

/** Rincian slip seperti di aplikasi. Angka null bila akun tanpa ability upah.kelola. */
export interface PayslipPreview {
  employee: { name: string; registration_number?: string | null };
  period_label: string;
  net_pay: number | null;
  gross_pay?: number | null;
  total_deductions?: number | null;
  bank: { name: string | null; account_masked: string | null; holder?: string | null } | null;
  earnings: { label: string; amount: number | null }[];
  deductions: { label: string; amount: number | null }[];
}
