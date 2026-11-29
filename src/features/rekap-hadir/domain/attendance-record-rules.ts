/**
 * ATURAN & LABEL REKAP DAFTAR HADIR (tanpa React).
 *
 *   CLOCK_NOTE_LABEL.late                    -> "Terlambat"
 */
import type {
  ClockNoteCode,
  RecordFlag,
  RecorderType,
} from "./attendance-record";

export const RECORDS_PER_PAGE = 10;

export const CLOCK_NOTE_LABEL: Record<ClockNoteCode, string> = {
  on_time: "Tepat Waktu",
  late: "Terlambat",
  early_leave: "Pulang Cepat",
  no_clock_out: "Tidak Absen Pulang",
  absent: "Tidak Hadir",
};

export const CLOCK_NOTE_TONE: Record<ClockNoteCode, "success" | "warning" | "danger" | "neutral"> = {
  on_time: "success",
  late: "warning",
  early_leave: "warning",
  no_clock_out: "danger",
  absent: "neutral",
};

export const RECORD_FLAG_LABEL: Record<RecordFlag, string> = {
  outside_area: "Di Luar Area",
  offline: "Offline",
  by_supervisor: "Oleh Atasan",
  field_duty: "Dinas Luar",
  rejected_period_locked: "Ditolak: Periode Dikunci",
  manual: "Manual",
};

export const RECORD_FLAG_TONE: Record<RecordFlag, "danger" | "warning" | "info" | "premium" | "brand"> = {
  outside_area: "danger",
  offline: "warning",
  by_supervisor: "info",
  field_duty: "info",
  rejected_period_locked: "danger",
  manual: "premium",
};

export const RECORDER_LABEL: Record<RecorderType, string> = {
  self: "Mandiri",
  supervisor: "Atasan",
  admin: "Admin (manual)",
};

export const MODE_LABEL = { regular: "Lokasi Kerja", field_duty: "Dinas Luar" } as const;

/** Pilihan saringan tetap (mode server: tidak bisa dihitung dari isi halaman). */
export const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));

/** "06.52" dari "06:52" (penulisan jam di layar memakai titik). */
export function displayTime(time: string | null | undefined): string {
  return time ? time.replace(":", ".") : "-";
}
