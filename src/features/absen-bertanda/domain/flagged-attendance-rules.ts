/**
 * ATURAN TAMPILAN ABSEN BERTANDA (tanpa React).
 */
import type { AttendanceFlag, FlaggedAttendance, ReviewStatus } from "./flagged-attendance";

export const FLAGGED_PER_PAGE = 25;

export const FLAG_OPTIONS: { value: AttendanceFlag; label: string }[] = [
  { value: "outside_area", label: "Di luar area" },
  { value: "offline", label: "Offline" },
  { value: "by_supervisor", label: "Oleh atasan" },
  { value: "field_duty", label: "Dinas luar" },
  { value: "rejected_period_locked", label: "Ditolak: periode dikunci" },
];

export const FLAG_TONE: Record<AttendanceFlag, "danger" | "warning" | "info" | "premium"> = {
  outside_area: "danger",
  offline: "warning",
  by_supervisor: "info",
  field_duty: "premium",
  rejected_period_locked: "danger",
};

export function flagLabel(flag: AttendanceFlag): string {
  return FLAG_OPTIONS.find((option) => option.value === flag)?.label ?? flag;
}

export const REVIEW_STATUS_OPTIONS: { value: ReviewStatus; label: string; tone: "warning" | "success" | "info" | "danger" }[] = [
  { value: "pending", label: "Perlu Ditinjau", tone: "warning" },
  { value: "reviewed", label: "Diterima", tone: "success" },
  { value: "corrected", label: "Dikoreksi", tone: "info" },
  { value: "needs_correction", label: "Arahkan Koreksi", tone: "danger" },
  { value: "awaiting_supervisor", label: "Menunggu Atasan", tone: "warning" },
];

export function reviewStatusOption(status: ReviewStatus) {
  return REVIEW_STATUS_OPTIONS.find((option) => option.value === status) ?? REVIEW_STATUS_OPTIONS[0];
}

/** Baris yang bisa ditandai sudah ditinjau (yang perlu koreksi harus lewat Koreksi Manual). */
export function canMarkReviewed(row: FlaggedAttendance): boolean {
  return row.review.status === "pending";
}

/** 169 -> "2 j 49 m"; 0 -> "langsung"; 4320 -> "3 hari" */
export function formatDelay(minutes: number): string {
  if (minutes <= 1) return "langsung";
  const days = Math.floor(minutes / 1440);
  if (days >= 1) return `${days} hari`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} j ${rest} m` : `${rest} m`;
}

export const EVENT_TYPE_LABEL = { clock_in: "Masuk", clock_out: "Pulang" } as const;

/** Keterangan lokasi singkat untuk tabel, mis. "312 m · akurasi 18 m" atau "dalam area · 40 m". */
export function locationNote(row: FlaggedAttendance): string {
  const { location } = row;
  if (row.flags.includes("by_supervisor")) return "GPS atasan · tanpa validasi area";
  if (row.flags.includes("field_duty")) return "tanpa cek area";
  if (location.distance_m === null) return "-";
  if (row.flags.includes("outside_area")) {
    return `${location.distance_m} m · akurasi ${location.accuracy_m ?? "-"} m`;
  }
  return `dalam area · ${location.distance_m} m`;
}
