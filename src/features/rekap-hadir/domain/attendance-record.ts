/**
 * REKAP DAFTAR HADIR (desain v2): SEMUA absen, satu baris per karyawan per tanggal, + ringkasan untuk manajemen.
 * Kontrak: docs/prompt-backend-desain-v2.md Bagian E1.
 *
 *   GET /attendance-records          satu halaman baris (dihalamankan server)
 *   GET /attendance-records/summary  4 kartu + kehadiran per subunit + 3 peringkat
 *   GET /attendance-records/export   Excel
 */
import type { AttendanceFlag, ReviewStatus } from "@/features/absen-bertanda";
import type { EmployeeIdentity } from "@/types/api/employee-identity";
import type { PagedResult } from "@/types/api/paged";

/** Keterangan jam masuk / pulang terhadap shift hari itu (toleransi diatur server). */
export type ClockNoteCode = "on_time" | "late" | "early_leave" | "no_clock_out" | "absent";

/** Tanda pada absen satu hari. "manual" = absen manual oleh admin (tahap E3). */
export type RecordFlag = AttendanceFlag | "manual";

/** Siapa yang mencatat absen: karyawan sendiri, atasan, atau admin (absen manual). */
export type RecorderType = "self" | "supervisor" | "admin";

/** Satu absen (masuk ATAU pulang) di baris rekap. */
export interface RecordClock {
  /** Id absen mobile; null untuk absen manual / unggahan Excel */
  event_id: string | null;
  /** Jam "HH:MM" */
  time: string;
  /** server = jam online; device = jam HP (absen offline) */
  time_source: "server" | "device";
  received_at: string | null;
  /** Jeda kirim absen offline (menit); 0 untuk online */
  sync_delay_minutes: number;
  location_name: string | null;
  latitude: number | null;
  longitude: number | null;
  /** null = tanpa cek area (oleh atasan, dinas luar, manual) */
  distance_m: number | null;
  accuracy_m: number | null;
  inside_area: boolean | null;
  note: { code: ClockNoteCode; minutes: number; label: string };
}

/** Satu baris Rekap Daftar Hadir. */
export interface AttendanceRecord {
  id: string;
  /** Identitas karyawan PADA tanggal absen */
  employee: EmployeeIdentity;
  date: string;
  /** regular = di lokasi kerja; field_duty = dinas luar */
  mode: "regular" | "field_duty";
  /** Kode daftar hadir: K, S, I, C, M, L, ...; null = belum ada kode (mis. tidak hadir tanpa keterangan) */
  attendance_code: string | null;
  /** null = tidak ada absen hari itu */
  source: "mobile" | "supervisor" | "manual" | "import" | null;
  shift: { code: string; name: string; start: string; end: string } | null;
  clock_in: RecordClock | null;
  clock_out: RecordClock | null;
  flags: RecordFlag[];
  /** null = tidak ada absen hari itu */
  recorded_by: { type: RecorderType; name: string | null } | null;
  /** Diisi bila baris ini absen manual (untuk membuka Detail Absen Manual) */
  manual_attendance_id: string | null;
  /**
   * Tinjauan absen bertanda hari itu; null = tidak ada tanda. `status` = status terburuk (untuk kolom Tinjauan);
   * `events` = tiap absen bertanda beserta statusnya (untuk Tandai Sudah Ditinjau / Arahkan Koreksi).
   */
  review: { status: ReviewStatus; events: { id: string; status: ReviewStatus }[] } | null;
}

/** Filter halaman (berlaku untuk ringkasan & tabel). */
export interface AttendanceRecordFilter {
  date_from: string;
  date_to: string;
  sub_unit_id: string;
  work_group_id: string;
}

/** Query tabel: filter halaman + cari / saringan judul kolom + urutan + halaman. */
export interface AttendanceRecordQuery extends AttendanceRecordFilter {
  search: string;
  position_title: string[];
  sub_unit_ids: string[];
  placement_object_name: string[];
  work_group_name: string[];
  mode: string[];
  clock_in_note: string[];
  clock_out_note: string[];
  flags: string[];
  recorded_by: string[];
  review_status: string[];
  /** Id kolom, diawali "-" bila turun; "" = bawaan server (-date) */
  sort: string;
  page: number;
  per_page: number;
}

export type AttendanceRecordPage = PagedResult<AttendanceRecord>;

/** Satu karyawan di kartu peringkat. */
export interface RankedEmployee {
  employee: EmployeeIdentity;
  attendance_rate?: number;
  present_days?: number;
  scheduled_days?: number;
  on_time_days?: number;
  absence_note?: string;
  late_count?: number;
  avg_late_minutes?: number;
}

/** Satu baris kartu "Kehadiran per Subunit". */
export interface SubUnitAttendance {
  id: string;
  name: string;
  employees: number;
  attendance_rate: number;
  punctuality_rate: number;
  late: number;
  early_leave: number;
  absent: number;
  without_notice: number;
  unreviewed: number;
}

export interface AttendanceRecordSummary {
  attendance: {
    rate: number;
    present_days: number;
    scheduled_days: number;
    from_app: number;
    manual: number;
    field_duty: number;
    avg_present_per_day: number;
  };
  punctuality: { rate: number; on_time: number; late: number; avg_late_minutes: number; early_leave: number; no_clock_out: number };
  absence: { days: number; rate: number; permit: number; sick: number; leave: number; without_notice: number };
  needs_review: {
    unreviewed: number;
    flagged_total: number;
    outside_area: number;
    offline: number;
    rejected_period_locked: number;
    awaiting_supervisor: number;
  };
  by_sub_unit: SubUnitAttendance[];
  unit_total: Omit<SubUnitAttendance, "id" | "name">;
  ranking: { most_diligent: RankedEmployee[]; needs_attention: RankedEmployee[]; most_late: RankedEmployee[] };
}
