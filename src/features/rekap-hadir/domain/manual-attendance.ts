/**
 * ABSEN MANUAL oleh atasan / admin (desain v2 "Tambah Absen Karyawan"): untuk karyawan yang tidak bisa absen dari aplikasi.
 * Kontrak: docs/prompt-backend-desain-v2.md Bagian E3 (laporan final backend: api/docs/laporan-desain-v2.md).
 *
 *   GET  /manual-attendances/context?employee_id=&date=          isi panel form Per Karyawan
 *   GET  /manual-attendances/group-preview?work_group_id=&date=  isi tabel Per Regu
 *   POST /manual-attendances                                      simpan (multipart, karena lampiran)
 *   GET  /manual-attendances/{id}                                 detail
 *   POST /manual-attendances/{id}/cancel  { reason }              batalkan
 *
 * Alasan = TEKS BEBAS wajib 5–500 karakter (keputusan pemilik), bukan kode pilihan.
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

export type ClockType = "in_out" | "in_only" | "out_only";
export type LocationMode = "work_location" | "field_duty";

/** Shift hari itu dari jadwal regu; null = tidak ada jadwal. */
export interface ManualShift {
  code: string;
  name: string;
  start: string;
  end: string;
}

/** Absen yang sudah ada di tanggal itu (dari aplikasi / unggahan). Jam yang sudah ada tidak ditimpa server. */
export interface ExistingAttendance {
  clock_in: string | null;
  clock_out: string | null;
  source?: string;
}

/** Alasan karyawan tidak bisa diabsenkan manual di tanggal itu. */
export type ManualBlockReason = "period_locked" | "outside_sub_unit" | "on_leave" | "already_complete";

/** Isi panel form Per Karyawan. */
export interface ManualAttendanceContext {
  employee: EmployeeIdentity & { supervisor_name: string | null };
  shift: ManualShift | null;
  work_group_locations: { id: string; name: string }[];
  existing: ExistingAttendance | null;
  /** null = boleh dicatat */
  blocked_reason: ManualBlockReason | null;
}

/** Status anggota regu di tanggal itu (tabel Per Regu). */
export type MemberStatus = "not_clocked" | "complete" | "clock_in_only" | "clock_out_only" | "on_leave" | "permit" | "sick";

export interface GroupPreviewMember {
  employee: EmployeeIdentity;
  current_status: MemberStatus;
  existing: ExistingAttendance | null;
  selectable: boolean;
  skip_reason: ManualBlockReason | null;
}

export interface GroupPreview {
  shift: ManualShift | null;
  locations: { id: string; name: string }[];
  members: GroupPreviewMember[];
}

/** Isian simpan Per Karyawan. */
export interface EmployeeManualPayload {
  mode: "employee";
  employee_id: string;
  date: string;
  clock_type: ClockType;
  clock_in: string;
  clock_out: string;
  location_mode: LocationMode;
  location_id: string;
  field_duty_place: string;
  reason: string;
  note: string;
  attachment: File | null;
}

/** Isian simpan Per Regu (satu lokasi & alasan untuk semua yang dicentang). */
export interface GroupManualPayload {
  mode: "work_group";
  work_group_id: string;
  date: string;
  location_id: string;
  reason: string;
  note: string;
  entries: { employee_id: string; clock_in: string; clock_out: string }[];
}

export type ManualAttendancePayload = EmployeeManualPayload | GroupManualPayload;

/** Hasil simpan: yang dibuat, yang dilewati (izin/cuti, sudah lengkap, ...), dan yang gagal. */
export interface ManualAttendanceResult {
  created: { id: string; employee_id: string; date: string }[];
  skipped: { employee_id: string; reason: string }[];
  failed: { employee_id: string; message: string }[];
}

/** Detail satu absen manual (sheet "Detail Absen Manual"). */
export interface ManualAttendanceDetail {
  id: string;
  employee: EmployeeIdentity;
  date: string;
  shift: ManualShift | null;
  clock_in: string | null;
  clock_out: string | null;
  clock_type: ClockType;
  location_mode: LocationMode;
  location_name: string | null;
  reason: string;
  note: string | null;
  attachment: { name: string; size: number; url: string } | null;
  created_by: { id: string; name: string } | null;
  created_at: string | null;
  cancelled_at: string | null;
  cancelled_by: { id: string; name: string } | null;
  cancel_reason: string | null;
}
