/**
 * PENGAJUAN LAYANAN MANDIRI dari aplikasi mobile (tahap 2, PRD 4.12–4.15):
 * izin, cuti, lembur, dan absen dinas luar. Alur: disetujui atasan -> diverifikasi Admin SDM -> mengisi kehadiran / lembur.
 */
import type { PagedResult } from "@/types/api/paged";

export type RequestType = "permit" | "leave" | "overtime" | "field_duty";
export type RequestStatus = "pending_supervisor" | "pending_hr" | "approved" | "rejected" | "cancelled";

export interface SelfServiceRequest {
  id: string;
  /** Nomor pengajuan, mis. "CT-2026-11-0042" */
  number: string;
  type: RequestType;
  employee: { id: string; name: string; position_title: string | null; work_group_name: string | null };
  /** Ringkasan rincian, mis. "Cuti Tahunan · 3 hari" */
  summary: string;
  date_range: { start: string; end: string };
  time_range: { start: string; end: string } | null;
  supervisor: { name: string; decision: "approved" | "rejected" | null; decided_at: string | null } | null;
  attachments_count: number;
  /** Mis. "Surat dokter" / "1 berkas"; null = tanpa lampiran */
  attachment_label: string | null;
  status: RequestStatus;
}

export interface SelfServiceRequestQuery {
  /** "" = semua jenis */
  type: string;
  status: string;
  sub_unit_id: string;
  /** "YYYY-MM" */
  period: string;
  search: string;
  page: number;
  per_page: number;
}

export interface SelfServiceRequestPage extends PagedResult<SelfServiceRequest> {
  meta: PagedResult<SelfServiceRequest>["meta"] & {
    counts: { by_type: Record<"all" | RequestType, number> };
  };
}

export interface SelfServiceRequestSummary {
  pending_hr: number;
  pending_supervisor: number;
  pending_supervisor_overdue: number;
  approved_this_month: number;
  rejected_this_month: { total: number; by_supervisor: number; by_hr: number };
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
  employee_detail: { nik: string | null; employment_status: string; sub_unit_name: string | null };
  details: { label: string; value: string }[];
  /** Alasan (izin/cuti), keterangan (lembur), atau agenda (dinas luar) */
  description: string | null;
  /** `url` = alamat BFF /api/self-service-requests/{id}/attachments/{file} */
  attachments: { id?: string; name: string; size: string; url: string }[];
  timeline: TimelineStep[];
  /** Hasil pemeriksaan aturan, mis. "Diajukan H-9 (batas minimal H-3)." */
  checks: { ok: boolean; message: string }[];
  /** Izin / cuti: kekuatan regu pada tanggal yang sama */
  team_availability: { date: string; present: number; absent_names: string[]; total: number; tone: "success" | "warning" | "danger" }[] | null;
  /** Izin / cuti: akumulasi tahun ini per jenis (Casual tidak punya saldo cuti) */
  leave_accumulation: { year: number; items: { name: string; days: number; hours: number | null }[]; this_request_days: number } | null;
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
