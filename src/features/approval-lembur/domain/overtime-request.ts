/**
 * APPROVAL LEMBUR (desain v2 Bagian G, kontrak backend Bagian C + Tambahan C): lembur dari aplikasi mobile yang sudah
 * disetujui atasan, diverifikasi Superadmin. Superadmin boleh menyesuaikan jam yang disetujui (lembur.sesuaikan).
 * Biaya SELALU dihitung server (pengali & pembulatan dari Pengaturan Lembur); angka biaya null tanpa upah.kelola.
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import type { PagedResult } from "@/types/api/paged";

export type OvertimeStatus = "pending_supervisor" | "pending_hr" | "approved" | "rejected";

/** Rentang jam lembur "HH:MM" + durasi (menit). */
export interface OvertimeTimeRange {
  start: string;
  end: string;
  duration_minutes: number;
}

export interface OvertimeRequest {
  id: string;
  /** Mis. "LB-2026-11-0031" */
  number: string;
  /** Identitas PADA tanggal lembur (Bagian A) */
  employee: EmployeeIdentity;
  date: string;
  requested: OvertimeTimeRange;
  /** null sampai disetujui */
  approved: OvertimeTimeRange | null;
  /** Absen pulang hari itu "HH:MM"; null = belum ada */
  clock_out_at: string | null;
  shift: { code: string; name: string; start: string | null; end: string | null } | null;
  /** Rupiah; null tanpa upah.kelola */
  hourly_rate: number | null;
  requested_cost: number | null;
  approved_cost: number | null;
  /** disetujui − diajukan (negatif = hemat) */
  cost_difference: number | null;
  reason: string | null;
  supervisor: { name: string; decision: "approved" | "rejected" | null; decided_at: string | null } | null;
  status: OvertimeStatus;
  is_adjusted: boolean;
  /** ISO; null = backend belum mengirim (Tambahan C) */
  submitted_at: string | null;
  /**
   * Lembur yang sudah disetujui ini DIGANTI data yang lebih baru (yang berlaku data terakhir dari metode apa pun):
   * unggah Excel, tambah / ubah manual, atau pengajuan mobile lain yang disetujui. Jam disetujuinya tidak dihitung lagi
   * di rekap, upah, dan biaya disetujui. null / tidak dikirim = masih berlaku.
   */
  replaced?: OvertimeReplacedInfo | null;
}

/** Keterangan penggantian lembur yang sudah disetujui. */
export interface OvertimeReplacedInfo {
  /** Waktu diganti (ISO) */
  replaced_at: string;
  /** Sumber pengganti: "import_excel" | "manual" | "mobile" | "rekomendasi_sistem" */
  by_source: string;
  /** Akun yang mengganti; null = tanpa akun */
  by: { id: string; name: string } | null;
  /** No. pengajuan pengganti (bila diganti pengajuan mobile lain), mis. "LB-2026-11-0040" */
  by_number: string | null;
}

/** Filter halaman: periode, subunit, regu (berlaku untuk ringkasan & tabel). */
export interface OvertimeFilter {
  date_from: string;
  date_to: string;
  sub_unit_id: string;
  work_group_id: string;
}

/** Query tabel: filter halaman + cari / saringan judul kolom + urutan + halaman. */
export interface OvertimeQuery extends OvertimeFilter {
  search: string;
  status: string[];
  employment_status: string[];
  position_title: string[];
  division_name: string[];
  sub_unit_ids: string[];
  placement_object_name: string[];
  work_group_name: string[];
  supervisor_name: string[];
  supervisor_decision: string[];
  /** Diawali "-" bila turun; bawaan "-submitted_at" (terbaru dulu) */
  sort: string;
  page: number;
  per_page: number;
}

export type OvertimePage = PagedResult<OvertimeRequest>;

/** Satu baris kartu peringkat biaya disetujui. */
export interface CostGroup {
  id?: string | null;
  name: string | null;
  minutes: number;
  cost: number | null;
  count: number;
}

export interface OvertimeSummary {
  by_status: Record<OvertimeStatus, { count: number; minutes: number; estimated_cost: number | null }>;
  approved_cost_by: {
    sub_unit: CostGroup[];
    employment_status: CostGroup[];
    division: CostGroup[];
    placement_object: { top: CostGroup[]; others_count: number; others_cost: number | null };
  };
  /** Lembur disetujui yang disesuaikan admin (Tambahan C; boleh belum ada) */
  adjusted?: { count: number; minutes_diff: number; cost_diff: number | null };
}

/** Rincian perhitungan biaya (server). */
export interface OvertimeCalculation {
  base_salary: number | null;
  hourly_divisor: number;
  hourly_rate: number | null;
  first_hour: { hours: number; multiplier: number; amount: number | null };
  next_hours: { hours: number; multiplier: number; amount: number | null };
  total_before_rounding: number | null;
  total: number | null;
}

/** Satu langkah riwayat persetujuan. */
export interface OvertimeTimelineStep {
  step: string;
  actor_name: string | null;
  at: string | null;
  note: string | null;
  state: "done" | "now" | "todo" | "rejected";
}

export interface OvertimeDetail extends OvertimeRequest {
  /** null bila tanpa upah.kelola */
  calculation: { requested: OvertimeCalculation | null; approved: OvertimeCalculation | null };
  timeline: OvertimeTimelineStep[];
  adjustment: { reason: string | null; note_for_employee: string | null; adjusted_by: { id: string; name: string } | null; adjusted_at: string } | null;
  reject: { reason_code: string | null; reason: string | null } | null;
}

/** Hasil POST /calculate (hitung tanpa menyimpan). */
export interface OvertimeCalculateResult {
  /** Dibulatkan ke bawah per kelipatan Pengaturan Lembur */
  duration_minutes: number;
  calculation: OvertimeCalculation | null;
  cost: number | null;
  cost_difference: number | null;
}

export interface ApprovePayload {
  /** Kosong = sesuai jam diajukan */
  start?: string;
  end?: string;
  adjustment_reason?: string;
  note_for_employee?: string;
}

export interface RejectOvertimePayload {
  reason_code: string;
  reason: string;
  note_for_employee?: string;
}

export interface ApproveBulkResult {
  approved: { id: string; cost: number | null }[];
  failed: { id: string; message: string }[];
  totals: { count: number; minutes: number; cost: number | null };
}

export interface RejectBulkResult {
  rejected: { id: string }[];
  failed: { id: string; message: string }[];
}
