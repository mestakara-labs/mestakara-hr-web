/**
 * RIWAYAT ABSENSI SATU KARYAWAN (desain v2 "Detail Absensi Karyawan", juga tab Histori Absensi di Data Karyawan).
 * Kontrak: docs/prompt-backend-desain-v2.md Bagian F.
 *
 *   GET /employees/{id}/attendance-calendar?month=YYYY-MM           kalender satu bulan + kartu karyawan
 *   GET /employees/{id}/attendance-records?date_from=&date_to=      { summary, items } (maks. 92 hari)
 *   GET /employees/{id}/attendance-records/{date}                   detail satu tanggal (404 = tidak ada absen)
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

import type { AttendanceRecord } from "./attendance-record";

/** Status satu sel kalender. present/late/outside_area = kode K; permit/sick/leave = I/S/C. */
export type CalendarDayStatus =
  | "present"
  | "late"
  | "outside_area"
  | "permit"
  | "sick"
  | "leave"
  | "holiday"
  | "off"
  | "absent"
  | "upcoming";

export interface CalendarDay {
  date: string;
  status: CalendarDayStatus;
  /** Kode daftar hadir (K, S, I, C, L, M, ...) atau kode shift bila belum ada absen; null = tanpa jadwal */
  code: string | null;
  /** "HH:MM"; null = belum / tidak absen */
  clock_in: string | null;
  clock_out: string | null;
  is_today: boolean;
}

export interface AttendanceCalendar {
  /** Identitas karyawan (Bagian A) + nama atasan langsung */
  employee: EmployeeIdentity & { supervisor_name: string | null };
  /** false = karyawan tidak absen lewat aplikasi (mis. Tetap); `days` kosong */
  has_attendance_feature: boolean;
  /** "YYYY-MM" */
  month: string;
  days: CalendarDay[];
  summary: { present: number; late: number; outside_area: number; permit_sick_leave: number; absent: number; holiday: number };
}

/** Baris Daftar Kehadiran = baris Rekap Daftar Hadir tanpa `employee`. */
export type EmployeeRecordRow = Omit<AttendanceRecord, "employee">;

export interface EmployeeRecordSummary {
  work_days: number;
  present: number;
  late: number;
  outside_area: number;
  permit_sick_leave: number;
  absent: number;
  /** Total menit lembur tercatat dalam rentang (termasuk pengajuan lembur yang disetujui) */
  overtime_minutes?: number;
}

export interface EmployeeRecords {
  summary: EmployeeRecordSummary;
  items: EmployeeRecordRow[];
}

/** Integritas HP saat absen (semua false = aman). */
export interface ClockIntegrity {
  rooted: boolean;
  emulator: boolean;
  mocked_location: boolean;
  developer_mode: boolean;
}

/** Rincian satu absen (masuk / pulang) di pop up Detail Absen. Field null = tidak ada (mis. absen manual / Excel). */
export interface DayClockDetail {
  /** Jam di HP (ISO, waktu lokal) */
  device_time: string | null;
  /** "HH:MM" jam absen yang dipakai */
  time: string;
  /** ISO jam diterima server */
  received_at: string | null;
  sync_delay_minutes: number | null;
  time_source: "server" | "device" | null;
  location_name: string | null;
  distance_m: number | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
  radius_m: number | null;
  device_name: string | null;
  integrity: ClockIntegrity | null;
  flags: string[];
}

export interface AttendanceDayDetail {
  date: string;
  shift: { code: string; name: string; start: string | null; end: string | null } | null;
  clock_in: DayClockDetail | null;
  clock_out: DayClockDetail | null;
  work_minutes: number | null;
  /** Nilai mood (mis. "semangat") saat masuk / pulang; isi curhat tidak ikut */
  mood: { clock_in: string | null; clock_out: string | null };
  review: { status: string; note: string | null; reviewed_by: { id: string; name: string } | null; reviewed_at: string | null } | null;
  note: string | null;
  source: string | null;
}
