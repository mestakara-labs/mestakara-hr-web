/**
 * ABSEN BERTANDA: absen dari aplikasi mobile yang perlu ditinjau Admin (PRD 8.4).
 *
 * Tanda dihitung server: di luar area, offline, oleh atasan, dinas luar (tahap 2), dan ditolak karena periode dikunci.
 * Mengubah jam / kode kehadiran tetap lewat Koreksi Manual di Unggah Absensi; data asli absen tidak diubah.
 */
import type { PagedResult } from "@/types/api/paged";

export type AttendanceFlag = "outside_area" | "offline" | "by_supervisor" | "field_duty" | "rejected_period_locked";

/**
 * pending              Perlu Ditinjau
 * reviewed             Diterima (sudah ditinjau)
 * corrected            Dikoreksi (hari itu dikoreksi manual setelah absen ini)
 * needs_correction     Arahkan Koreksi (mis. ditolak karena periode dikunci)
 * awaiting_supervisor  Menunggu Atasan (dinas luar)
 */
export type ReviewStatus = "pending" | "reviewed" | "corrected" | "needs_correction" | "awaiting_supervisor";

export interface FlaggedAttendance {
  id: string;
  employee: { id: string; name: string; nik: string | null };
  work_group: { id: string; name: string } | null;
  /** "YYYY-MM-DD" */
  date: string;
  event_type: "clock_in" | "clock_out";
  shift: { name: string; start: string; end: string } | null;
  /** Waktu kejadian: jam server (online) atau jam HP (offline) */
  occurred_at: string;
  time_source: "server" | "device";
  received_at: string;
  sync_delay_minutes: number;
  location: {
    /** Lokasi terdekat; null untuk absen oleh atasan / dinas luar (tanpa cek area) */
    name: string | null;
    latitude: number | null;
    longitude: number | null;
    radius_m: number | null;
    distance_m: number | null;
    accuracy_m: number | null;
    effective_distance_m: number | null;
    event_latitude: number;
    event_longitude: number;
  };
  flags: AttendanceFlag[];
  /** Atasan yang mencatat (absen oleh atasan); null = mandiri */
  recorded_by: { id: string; name: string } | null;
  device_name: string | null;
  integrity: { rooted: boolean; emulator: boolean; mocked_location: boolean } | null;
  /** Mood saat absen (isi curhat TIDAK pernah ikut di sini) */
  mood: string | null;
  field_duty: { destination: string; agenda: string; party: string | null; estimated_end: string | null; letter_number: string | null } | null;
  review: { status: ReviewStatus; note: string | null; reviewed_by: string | null; reviewed_at: string | null };
}

export interface FlaggedAttendanceQuery {
  /** "YYYY-MM" */
  period: string;
  /** Kosong = semua tanda */
  flags: AttendanceFlag[];
  review_status: string;
  sub_unit_id: string;
  work_group_id: string;
  search: string;
  page: number;
  per_page: number;
}

export type FlaggedAttendancePage = PagedResult<FlaggedAttendance>;

/** Ringkasan satu periode (bentuk final backend). */
export interface FlaggedAttendanceSummary {
  period: string;
  total: number;
  /** Jumlah absen per tanda */
  by_flag: Record<AttendanceFlag, number>;
  /** Perlu Ditinjau + Menunggu Atasan */
  unreviewed: number;
  by_status: Record<ReviewStatus, number>;
  /** null = tidak ada absen offline */
  average_offline_sync_delay_minutes: number | null;
  /** Jumlah atasan yang mencatat absen bawahan */
  supervisor_recorders: number;
}
