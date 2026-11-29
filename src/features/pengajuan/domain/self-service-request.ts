/**
 * APPROVAL IZIN/CUTI dari aplikasi mobile (PRD 4.12–4.15, desain v2 Bagian F / kontrak backend Bagian B):
 * izin, cuti, dan absen dinas luar. Alur: disetujui atasan -> diverifikasi Superadmin -> mengisi kehadiran.
 * Lembur TIDAK lagi di sini (pindah ke Approval Lembur); tipe "overtime" tetap ada untuk detail lama.
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import type { PagedResult } from "@/types/api/paged";

export type RequestType = "permit" | "leave" | "overtime" | "field_duty";
export type RequestStatus = "pending_supervisor" | "pending_hr" | "approved" | "rejected" | "cancelled";

export interface SelfServiceRequest {
  id: string;
  /** Nomor pengajuan, mis. "CT-2026-11-0042" */
  number: string;
  type: RequestType;
  /** Identitas karyawan PADA tanggal mulai (Bagian A) */
  employee: EmployeeIdentity;
  /** Ringkasan rincian, mis. "Cuti Tahunan · 3 hari" */
  summary: string;
  date_range: { start: string; end: string };
  time_range: { start: string; end: string } | null;
  supervisor: { name: string; decision: "approved" | "rejected" | null; decided_at: string | null } | null;
  attachments_count: number;
  /** Mis. "Surat dokter" / "1 berkas"; null = tanpa lampiran */
  attachment_label: string | null;
  status: RequestStatus;
  /** ISO; null = backend belum mengirim (Tambahan B) */
  submitted_at: string | null;
  /** Hari kerja menurut jadwal (izin per jam: days 0 + hours); null = backend belum mengirim */
  duration: { days: number; hours: number | null } | null;
}

/** Filter halaman: periode, subunit, regu (berlaku untuk ringkasan & tabel). */
export interface SelfServiceRequestFilter {
  date_from: string;
  date_to: string;
  sub_unit_id: string;
  work_group_id: string;
}

/** Query tabel: filter halaman + cari / saringan judul kolom + urutan + halaman. */
export interface SelfServiceRequestQuery extends SelfServiceRequestFilter {
  search: string;
  type: string[];
  status: string[];
  position_title: string[];
  sub_unit_ids: string[];
  placement_object_name: string[];
  work_group_name: string[];
  supervisor_name: string[];
  supervisor_decision: string[];
  /** Id kolom, diawali "-" bila turun; bawaan "-submitted_at" (terbaru dulu) */
  sort: string;
  page: number;
  per_page: number;
}

export interface SelfServiceRequestPage extends PagedResult<SelfServiceRequest> {
  meta: PagedResult<SelfServiceRequest>["meta"] & {
    counts?: { by_type: Partial<Record<"all" | RequestType, number>> };
  };
}

export interface SelfServiceRequestSummary {
  pending_hr: number;
  pending_supervisor: number;
  pending_supervisor_overdue: number;
  approved_this_month: number;
  rejected_this_month: { total: number; by_supervisor: number; by_hr: number };
  /** Kartu Alur Approval (rentang tanggal). Field bertanda ? = Tambahan B, boleh belum ada. */
  flow?: {
    submitted: number;
    pending_supervisor: number;
    pending_hr: number;
    approved: number;
    rejected: number;
    avg_process_days?: number | null;
    pending_supervisor_overdue?: number;
    rejected_by_supervisor?: number;
    rejected_by_hr?: number;
  };
}

/** Hasil verifikasi massal (bentuk lama `verified` tetap diterima). */
export interface VerifyBulkResult {
  approved: { id: string }[];
  failed: { id: string; message: string }[];
}

/** Satu langkah alur persetujuan. */
export interface TimelineStep {
  step: string;
  actor_name: string | null;
  at: string | null;
  note: string | null;
  /** done = selesai, now = sedang menunggu, todo = belum, rejected = ditolak di langkah ini */
  state: "done" | "now" | "todo" | "rejected";
}

/** Detail satu pengajuan. Baris `details` sudah diformat server (label + isi). */
export interface SelfServiceRequestDetail extends SelfServiceRequest {
  submitted_at: string;
  employee_detail: { nik: string | null; registration_number?: string | null; employment_status: string; sub_unit_name: string | null };
  details: { label: string; value: string }[];
  /** Alasan (izin/cuti), keterangan (lembur), atau agenda (dinas luar) */
  description: string | null;
  /** `url` = alamat BFF /api/leave-requests/{id}/attachments/{file} */
  attachments: { id?: string; name: string; size: string; url: string }[];
  timeline: TimelineStep[];
  /** Hasil pemeriksaan aturan, mis. "Diajukan H-9 (batas minimal H-3)." */
  checks: { ok: boolean; message: string }[];
  /** Izin / cuti: kekuatan regu pada tanggal yang sama */
  team_availability: { date: string; present: number; absent_names: string[]; total: number; tone: "success" | "warning" | "danger" }[] | null;
  /** Lembur: rekap bulan berjalan; perkiraan upah hanya untuk ability upah.kelola */
  overtime_recap: { month_label: string; total_hours: number; count: number; week_hours: number; estimated_pay: number | null } | null;
  /** Dinas luar: titik GPS saat absen (tanpa cek area) */
  field_duty_location: { latitude: number; longitude: number; accuracy_m: number; address: string | null } | null;
}

/** Alasan penolakan (pilihan cepat). */
export const REJECT_REASONS = [
  { value: "team_short", label: "Kekuatan tim kurang" },
  { value: "attachment_invalid", label: "Lampiran tidak sesuai" },
  { value: "too_late", label: "Kurang dari batas pengajuan" },
  { value: "other", label: "Lainnya" },
] as const;

export interface RejectPayload {
  reason_code: string;
  reason: string;
  note_for_employee: string;
}
